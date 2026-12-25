import { mergeFieldErrors } from '@common/errors/merge-field-errors';
import { deferredFieldErrorsOf } from '@common/pipes/deferred-field-errors-of';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  InvalidatePublicCatalogUseCase,
  ListVendorPickerItemsUseCase,
  ReadCatalogNamesUseCase,
} from '@modules/catalog';
import { ReleaseCancelledAdhaOrdersUseCase } from '@modules/orders';
import { AdhaSlotBookingsService } from '@modules/scheduling';
import { StaffMembersService } from '@modules/staff';
import type { AdhaActor } from './adha-actor.type';
import { ADHA_AUDIT } from './adha-audit-actions.constants';
import type { AdhaSeasonRow } from './adha-season-row.type';
import type { AdhaSlotPlan } from './adha-slot-plan.type';
import { isOrderSlotReference } from './is-order-slot-reference';
import { adhaSeasonSnapshot } from './adha-season-snapshot';
import { assertAdhaBookingsKept } from './assert-adha-bookings-kept';
import { assertAdhaSeasonActivatable } from './assert-adha-season-activatable';
import { checkAdhaSeason } from './check-adha-season';
import type { AdhaCuttingStyleListResponseDto } from './dto/adha-cutting-style-list-response.dto';
import type { AdhaSeasonResponseDto } from './dto/adha-season-response.dto';
import type { PublicAdhaSeasonResponseDto } from './dto/public-adha-season-response.dto';
import type { ReplaceAdhaSeasonDto } from './dto/replace-adha-season.dto';
import { planAdhaSlots } from './plan-adha-slots';
import { toAdhaSeasonResponse } from './to-adha-season-response';
import { toCalendarDate } from './to-calendar-date';
import { toDateColumn } from './to-date-column';
import { toPublicAdhaSeasonResponse } from './to-public-adha-season-response';

/**
 * The Eid al-Adha season (tables `adha_seasons`, `adha_days`, `adha_slots`; ADH-API-1
 * #131): one row, absent until the first save. Every write takes the season lock, checks against
 * what is saved, writes and audits in one transaction, then forgets the cached public
 * catalog (Adha products show or hide with the season). Reads are not cached.
 */
@Injectable()
export class AdhaSeasonService {
  constructor(
    private readonly db: DbContext,
    // Narrowed to what is used, so a unit test passes a plain object.
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
    private readonly bookings: AdhaSlotBookingsService,
    private readonly cancelledOrders: ReleaseCancelledAdhaOrdersUseCase,
    private readonly pickerItems: ListVendorPickerItemsUseCase,
    private readonly catalogNames: ReadCatalogNamesUseCase,
    private readonly invalidateCatalog: InvalidatePublicCatalogUseCase,
    private readonly staff: StaffMembersService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** The season as the admin manages it; NOT_FOUND before the first save. */
  async admin(): Promise<AdhaSeasonResponseDto> {
    const row = await this.readRow();
    if (row === null) throw new AppError(ErrorCode.NOT_FOUND);
    return this.toResponse(row);
  }

  /** The active season for customers; NOT_FOUND with none or an inactive one. */
  async public(): Promise<PublicAdhaSeasonResponseDto> {
    const row = await this.readRow();
    if (row === null || !row.isActive) throw new AppError(ErrorCode.NOT_FOUND);
    return toPublicAdhaSeasonResponse(row, this.clock.now());
  }

  /** Every active cutting style, oldest first: what a season day can offer. */
  async cuttingStyles(): Promise<AdhaCuttingStyleListResponseDto> {
    const items = await this.pickerItems.execute('cutting_styles');
    return {
      items: items.map((item) => ({ id: item.id, name: { ...item.name } })),
    };
  }

  /** Replaces the whole season (contract §2.2); slots keep their ids by (date, start). */
  async replace(
    body: ReplaceAdhaSeasonDto,
    actor: AdhaActor,
  ): Promise<AdhaSeasonResponseDto> {
    const row = await this.transactions.run(async () => {
      await this.lockSeason();
      const saved = await this.readRow();
      if (saved !== null) await this.lockSlots(saved.id);
      const activeCuts = await this.pickerItems.execute('cutting_styles');
      // The DTO's field errors and the rules answer together (QA ADH-F5).
      const fieldErrors = deferredFieldErrorsOf(body);
      const errors = mergeFieldErrors(
        fieldErrors,
        checkAdhaSeason(body, {
          today: RiyadhCalendar.dateOf(this.clock.now()),
          savedDates: new Set(
            (saved?.days ?? []).map((day) => toCalendarDate(day.date)),
          ),
          activeCutIds: new Set(activeCuts.map((cut) => cut.id)),
          invalidFields: fieldErrors.map((error) => error.field),
        }),
      );
      if (errors.length > 0)
        throw new AppError(ErrorCode.VALIDATION_FAILED, { details: errors });
      if (saved?.isActive === true && body.days.length === 0)
        throw new AppError(ErrorCode.ADHA_SEASON_EMPTIED);
      const plan = planAdhaSlots(saved, body);
      assertAdhaBookingsKept(
        plan,
        await this.bookings.bookedOf(
          [...plan.kept, ...plan.dropped].map((slot) => slot.id),
        ),
      );

      const seasonId = await this.saveSeason(saved, body, actor.userId);
      const droppedIds = plan.dropped.map((slot) => slot.id);
      await this.bookings.removeEmpty(droppedIds);
      // Only a live order keeps a slot (§2.2): a cancelled one lets go (QA ADH-F2).
      await this.cancelledOrders.execute(droppedIds);
      const keptIds = new Map(
        plan.kept.map((slot) => [`${slot.date} ${slot.start}`, slot.id]),
      );
      for (const slot of plan.dropped) await this.deleteSlot(slot);
      await this.query(async () => {
        await this.db.client.adhaDay.deleteMany({
          where: {
            seasonId,
            date: { notIn: body.days.map((day) => toDateColumn(day.date)) },
          },
        });
        for (const day of body.days) {
          const fields = {
            methods: day.methods,
            cookingAllowed: day.cookingAllowed,
            allowedCutIds: day.allowedCutIds,
          };
          const { id: dayId } = await this.db.client.adhaDay.upsert({
            where: {
              seasonId_date: { seasonId, date: toDateColumn(day.date) },
            },
            create: { seasonId, date: toDateColumn(day.date), ...fields },
            update: fields,
            select: { id: true },
          });
          for (const slot of day.slots) {
            const minutes = {
              endMinute: RiyadhCalendar.minutesOf(slot.end),
              capacity: slot.capacity,
            };
            const keptId = keptIds.get(`${day.date} ${slot.start}`);
            if (keptId === undefined)
              await this.db.client.adhaSlot.create({
                data: {
                  dayId,
                  startMinute: RiyadhCalendar.minutesOf(slot.start),
                  ...minutes,
                },
              });
            else
              await this.db.client.adhaSlot.update({
                where: { id: keptId },
                data: minutes,
              });
          }
        }
      });

      const after = await this.readSaved();
      await this.audit.write({
        actorId: actor.userId,
        ...ADHA_AUDIT.seasonUpdated,
        entityId: after.id,
        entityLabel: String(after.hijriYear),
        before: saved === null ? null : adhaSeasonSnapshot(saved),
        after: adhaSeasonSnapshot(after),
        ip: actor.ip,
      });
      return after;
    });
    await this.invalidateCatalog.execute();
    return this.toResponse(row);
  }

  /** Turns the season on (contract §2.3); already on: the same answer, nothing written. */
  activate(actor: AdhaActor): Promise<AdhaSeasonResponseDto> {
    return this.setActive(true, actor);
  }

  /** Turns the season off; already off: the same answer, nothing written. */
  deactivate(actor: AdhaActor): Promise<AdhaSeasonResponseDto> {
    return this.setActive(false, actor);
  }

  private async setActive(
    isActive: boolean,
    actor: AdhaActor,
  ): Promise<AdhaSeasonResponseDto> {
    const { row, changed } = await this.transactions.run(async () => {
      await this.lockSeason();
      const saved = await this.readRow();
      if (saved === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (saved.isActive === isActive) return { row: saved, changed: false };
      if (isActive)
        assertAdhaSeasonActivatable(
          saved,
          RiyadhCalendar.dateOf(this.clock.now()),
        );
      await this.query(() =>
        this.db.client.adhaSeason.update({
          where: { id: saved.id },
          data: { isActive, updatedById: actor.userId },
        }),
      );
      await this.audit.write({
        actorId: actor.userId,
        ...(isActive
          ? ADHA_AUDIT.seasonActivated
          : ADHA_AUDIT.seasonDeactivated),
        entityId: saved.id,
        entityLabel: String(saved.hijriYear),
        before: { isActive: String(saved.isActive) },
        after: { isActive: String(isActive) },
        ip: actor.ip,
      });
      return { row: await this.readSaved(), changed: true };
    });
    if (changed) await this.invalidateCatalog.execute();
    return this.toResponse(row);
  }

  /** Creates the row on the first save, else replaces its fields; answers its id. */
  private async saveSeason(
    saved: AdhaSeasonRow | null,
    body: ReplaceAdhaSeasonDto,
    actorId: string,
  ): Promise<string> {
    const fields = {
      hijriYear: body.hijriYear,
      bookingOpensAt: new Date(body.bookingOpensAt),
      earlyBookingEndsAt:
        body.earlyBookingEndsAt === null
          ? null
          : new Date(body.earlyBookingEndsAt),
      lastBookingDate: toDateColumn(body.lastBookingDate),
      eidDate: toDateColumn(body.eidDate),
      cancelUntilHoursBefore: body.cancelUntilHoursBefore ?? 48,
      updatedById: actorId,
    };
    const row = await this.query(() =>
      saved === null
        ? this.db.client.adhaSeason.create({
            data: fields,
            select: { id: true },
          })
        : this.db.client.adhaSeason.update({
            where: { id: saved.id },
            data: fields,
            select: { id: true },
          }),
    );
    return row.id;
  }

  private async toResponse(row: AdhaSeasonRow): Promise<AdhaSeasonResponseDto> {
    const cutIds = [...new Set(row.days.flatMap((day) => day.allowedCutIds))];
    const [cuts, names] = await Promise.all([
      this.catalogNames.execute('cutting_style', cutIds),
      this.staff.namesOf([row.updatedById]),
    ]);
    return toAdhaSeasonResponse(
      row,
      new Map(cuts.map((cut) => [cut.id, cut.name])),
      names.get(row.updatedById) ?? '',
      this.clock.now(),
    );
  }

  /**
   * The season with its days and slots, or null before the first save (also for the
   * module's reads of capacity and bookings). `findFirst`, not `findUnique`, for the
   * reason in OperationsSettingsService.readRow (#338).
   */
  readRow(): Promise<AdhaSeasonRow | null> {
    return this.query(() =>
      this.db.client.adhaSeason.findFirst({
        where: { singleton: true },
        include: { days: { include: { slots: true } } },
      }),
    );
  }

  private async readSaved(): Promise<AdhaSeasonRow> {
    const row = await this.readRow();
    if (row === null)
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error('adha_seasons has no row after a write'),
      });
    return row;
  }

  /**
   * Serialises every season write for the rest of the transaction (modules.md, row
   * locks). An advisory lock, not `FOR UPDATE`: before the first save there is no row to
   * lock, and two first saves would both insert.
   */
  private async lockSeason(): Promise<void> {
    await this.query(
      () =>
        this.db.client
          .$executeRaw`SELECT pg_advisory_xact_lock(hashtext('adha_seasons'))`,
    );
  }

  /**
   * Locks the saved slots of the season, in id order, before their bookings are read, so
   * a reservation (which reads the slot's capacity `FOR SHARE`) waits for the new
   * capacity instead of booking against the old one.
   */
  private async lockSlots(seasonId: string): Promise<void> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT s."id" FROM "adha_slots" s
        JOIN "adha_days" d ON d."id" = s."day_id"
        WHERE d."season_id" = ${seasonId}::uuid
        ORDER BY s."id"
        FOR UPDATE OF s`,
    );
  }

  /**
   * Deletes one removed slot. A live order still referring to it (the FK is RESTRICT;
   * cancelled ones were let go first) refuses it as a booking would,
   * ADHA_SLOT_HAS_BOOKINGS; the transaction then rolls back.
   */
  private async deleteSlot(
    slot: AdhaSlotPlan['dropped'][number],
  ): Promise<void> {
    try {
      await this.db.client.adhaSlot.delete({ where: { id: slot.id } });
    } catch (error) {
      try {
        mapPrismaError(error);
      } catch (mapped) {
        if (
          mapped instanceof AppError &&
          mapped.code === ErrorCode.CONFLICT &&
          isOrderSlotReference(mapped.details)
        )
          throw new AppError(ErrorCode.ADHA_SLOT_HAS_BOOKINGS, {
            details: { date: slot.date, start: slot.start, booked: 0 },
            cause: error,
          });
        throw mapped;
      }
    }
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
