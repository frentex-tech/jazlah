import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_ACCESS_READER } from '@common/auth/admin-access-reader.constants';
import type { AdminAccessReader } from '@common/auth/admin-access-reader.interface';
import { AppError } from '@common/errors/app-error';
import { Money } from '@common/money/money';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { AuditMetadata } from '@infra/audit/audit-metadata.type';
import type { AuditSnapshot } from '@infra/audit/audit-snapshot.type';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { CustomerProfilesService } from '@modules/customers';
import { FindOrderUseCase, type REFUND_CHOICES } from '@modules/orders';
import {
  ReadRefundableUseCase,
  RefundOrderByChoiceUseCase,
} from '@modules/refunds';
import { StaffMembersService } from '@modules/staff';
import { UsersService } from '@modules/users';
import { VendorDirectory } from '@modules/vendors';
import { ComplaintPhotosService } from './complaint-photos.service';
import type { ComplaintRow } from './complaint-row.type';
import { COMPLAINTS_AUDIT } from './complaints-audit-actions.constants';
import type { AdminComplaintPageResponseDto } from './dto/admin-complaint-page-response.dto';
import type { AdminComplaintResponseDto } from './dto/admin-complaint-response.dto';
import type { ComplaintAssigneeResponseDto } from './dto/complaint-assignee-response.dto';
import type { ListAdminComplaintsQueryDto } from './dto/list-admin-complaints-query.dto';
import type { RejectComplaintDto } from './dto/reject-complaint.dto';
import type { ResolveComplaintDto } from './dto/resolve-complaint.dto';

/** A complaint number as typed: `C-12`, `c12` or `12`. */
const COMPLAINT_NUMBER = /^c?-?(\d{1,9})$/i;

/** What a change writes to the complaint, and its audit entry. */
type Change = Readonly<{
  data: Readonly<{
    assigneeId?: string | null;
    priority?: ComplaintRow['priority'];
  }>;
  before: AuditSnapshot;
  after: AuditSnapshot;
  metadata?: AuditMetadata;
}>;

/** Who acts on a complaint, for its audit entry. */
type Actor = Readonly<{ userId: string; ip: string | null }>;

/**
 * The complaints queue of the admin dashboard (CAN-API-1): the filtered list, one
 * complaint, resolving or rejecting it (final; the customer is notified through the
 * outbox in the same transaction), assigning it to an active staff member and
 * escalating it. Every change locks the complaint's row first and is audited with its
 * before and after.
 */
@Injectable()
export class AdminComplaintsService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
    private readonly outbox: OutboxWriter,
    private readonly orders: FindOrderUseCase,
    private readonly vendors: VendorDirectory,
    private readonly profiles: CustomerProfilesService,
    private readonly users: UsersService,
    private readonly staff: StaffMembersService,
    private readonly photos: ComplaintPhotosService,
    private readonly refunds: RefundOrderByChoiceUseCase,
    private readonly refundable: ReadRefundableUseCase,
    @Inject(ADMIN_ACCESS_READER) private readonly access: AdminAccessReader,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Newest first; `q` is a complaint or order number, or part of the customer's name. */
  async list(
    query: ListAdminComplaintsQueryDto,
    language: Language,
  ): Promise<AdminComplaintPageResponseDto> {
    const page = toPageRequest(query);
    const { status, priority, vendorId, from, to, q } = query;
    const number = q === undefined ? null : COMPLAINT_NUMBER.exec(q)?.[1];
    const named = q === undefined ? [] : await this.profiles.userIdsNamed(q);
    // Under AND, so they never meet the createdAt and OR of keysetAfter.
    const and = [
      ...(from === undefined
        ? []
        : [{ createdAt: { gte: RiyadhCalendar.startOf(from) } }]),
      ...(to === undefined
        ? []
        : [
            {
              createdAt: {
                lt: RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
              },
            },
          ]),
      ...(q === undefined
        ? []
        : [
            {
              OR: [
                ...(number == null ? [] : [{ number: Number(number) }]),
                {
                  orderNumber: {
                    contains: escapeLikePattern(q),
                    mode: 'insensitive' as const,
                  },
                },
                { userId: { in: named } },
              ],
            },
          ]),
    ];
    const rows = await this.db.client.complaint.findMany({
      where: {
        ...(status === undefined ? {} : { status }),
        ...(priority === undefined ? {} : { priority }),
        ...(vendorId === undefined ? {} : { vendorId }),
        AND: and,
        ...keysetAfter(page.cursor),
      },
      orderBy: [...KEYSET_ORDER],
      take: page.limit + 1,
    });
    const complaints = toPage(rows, page.limit);
    return {
      items: await this.toResponses(complaints.items, language),
      nextCursor: toNextCursor(complaints),
    };
  }

  /** One complaint; NOT_FOUND for none. */
  async get(
    id: string,
    language: Language,
  ): Promise<AdminComplaintResponseDto> {
    const row = await this.db.client.complaint.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return (await this.toResponses([row], language))[0];
  }

  /**
   * Resolves it with a reply and, with `refundHalalas` above 0, a refund to `destination`
   * in the same transaction (`RefundOrderByChoiceUseCase`, once per complaint;
   * REFUND_EXCEEDS_PAID above what can still be refunded). COMPLAINT_NOT_OPEN once final.
   */
  async resolve(
    id: string,
    body: ResolveComplaintDto,
    actor: Actor,
    language: Language,
  ): Promise<AdminComplaintResponseDto> {
    await this.close(id, 'resolved', body, actor);
    return this.get(id, language);
  }

  /** Rejects it with a reply; COMPLAINT_NOT_OPEN once final. */
  async reject(
    id: string,
    body: RejectComplaintDto,
    actor: Actor,
    language: Language,
  ): Promise<AdminComplaintResponseDto> {
    await this.close(id, 'rejected', body, actor);
    return this.get(id, language);
  }

  /** Who a complaint can be assigned to: the active staff holding `complaints`, by name. */
  async assignees(): Promise<ComplaintAssigneeResponseDto[]> {
    const staff = await this.staff.activeHolding('complaints');
    return staff.map(({ userId, name }) => ({ id: userId, name }));
  }

  /**
   * Assigns it to an active staff member who can open complaints (the owner, or a role
   * holding `complaints`, as `assignees()`), or nobody with null: NOT_FOUND for anyone
   * not active staff, COMPLAINT_ASSIGNEE_NOT_ALLOWED for staff without the area. The
   * audit entry shows names; the ids are in its metadata.
   */
  async assign(
    id: string,
    staffUserId: string | null,
    actor: Actor,
    language: Language,
  ): Promise<AdminComplaintResponseDto> {
    if (staffUserId !== null) {
      const access = await this.access.accessOf(staffUserId);
      if (access === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      if (!access.isOwner && !access.permissions.includes('complaints')) {
        throw new AppError(ErrorCode.COMPLAINT_ASSIGNEE_NOT_ALLOWED);
      }
    }
    await this.change(id, actor, COMPLAINTS_AUDIT.assigned, async (before) => {
      const ids = [before.assigneeId, staffUserId];
      const names = await this.staff.namesOf(
        ids.filter((userId): userId is string => userId !== null),
      );
      const nameOf = (userId: string | null) =>
        userId === null ? null : (names.get(userId) ?? userId);
      return {
        data: { assigneeId: staffUserId },
        before: { assignee: nameOf(before.assigneeId) },
        after: { assignee: nameOf(staffUserId) },
        metadata: {
          assigneeIdBefore: before.assigneeId,
          assigneeId: staffUserId,
        },
      };
    });
    return this.get(id, language);
  }

  /** Escalates it (`urgent`) or back (`normal`). */
  async prioritise(
    id: string,
    priority: ComplaintRow['priority'],
    actor: Actor,
    language: Language,
  ): Promise<AdminComplaintResponseDto> {
    await this.change(id, actor, COMPLAINTS_AUDIT.prioritised, (before) => ({
      data: { priority },
      before: { priority: before.priority },
      after: { priority },
    }));
    return this.get(id, language);
  }

  private async close(
    id: string,
    status: 'resolved' | 'rejected',
    body: Readonly<{
      replyToCustomer: string;
      note?: string;
      refundHalalas?: number;
      destination?: (typeof REFUND_CHOICES)[number];
    }>,
    actor: Actor,
  ): Promise<void> {
    await this.transactions.run(async () => {
      const before = await this.lock(id);
      if (before.status !== 'pending') {
        throw new AppError(ErrorCode.COMPLAINT_NOT_OPEN);
      }
      const refund =
        body.refundHalalas !== undefined &&
        body.refundHalalas > 0 &&
        body.destination !== undefined
          ? { amount: body.refundHalalas, destination: body.destination }
          : null;
      // Where the money really went: the wallet when the card took none of it (QA M-12).
      let destination = refund?.destination ?? null;
      if (refund !== null) {
        const made = await this.refunds.execute({
          orderId: before.orderId,
          amount: Money.of(refund.amount),
          choice: refund.destination,
          reason: `C-${before.number}`,
          actorId: actor.userId,
          idempotencyKey: `complaint:${id}`,
        });
        destination = made.some((part) => part.destination === 'original')
          ? 'card'
          : 'wallet';
      }
      await this.db.client.complaint.update({
        where: { id },
        data: {
          ...(refund === null
            ? {}
            : {
                refundHalalas: refund.amount,
                refundDestination: destination,
              }),
          status,
          replyToCustomer: body.replyToCustomer,
          note: body.note ?? null,
          resolvedById: actor.userId,
          resolvedAt: this.clock.now(),
        },
      });
      await this.audit.write({
        actorId: actor.userId,
        ...(status === 'resolved'
          ? COMPLAINTS_AUDIT.resolved
          : COMPLAINTS_AUDIT.rejected),
        entityId: id,
        entityLabel: `C-${before.number}`,
        before: { status: before.status },
        after: {
          status,
          replyToCustomer: body.replyToCustomer,
          ...(refund === null ? {} : { refundHalalas: String(refund.amount) }),
        },
        ip: actor.ip,
      });
      await this.outbox.write(
        `complaint:${id}:${status}`,
        'notifications.transactional',
        {
          userId: before.userId,
          orderId: before.orderId,
          kind:
            status === 'resolved' ? 'complaint_resolved' : 'complaint_rejected',
        },
      );
    });
  }

  private async change(
    id: string,
    actor: Actor,
    action: Readonly<{ action: string; entity: string }>,
    decide: (before: ComplaintRow) => Change | Promise<Change>,
  ): Promise<void> {
    await this.transactions.run(async () => {
      const before = await this.lock(id);
      const change = await decide(before);
      await this.db.client.complaint.update({
        where: { id },
        data: change.data,
      });
      await this.audit.write({
        actorId: actor.userId,
        ...action,
        entityId: id,
        entityLabel: `C-${before.number}`,
        before: change.before,
        after: change.after,
        metadata: change.metadata,
        ip: actor.ip,
      });
    });
  }

  /** The complaint, its row locked for the rest of the transaction; NOT_FOUND for none. */
  private async lock(id: string): Promise<ComplaintRow> {
    await this.db.client.$queryRaw`
      SELECT "id" FROM "complaints" WHERE "id" = ${id}::uuid FOR UPDATE`;
    const row = await this.db.client.complaint.findUnique({ where: { id } });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return row;
  }

  private async toResponses(
    rows: readonly ComplaintRow[],
    language: Language,
  ): Promise<AdminComplaintResponseDto[]> {
    const userIds = rows.map((row) => row.userId);
    const staffIds = rows.flatMap((row) =>
      [row.assigneeId, row.resolvedById].filter(
        (id): id is string => id !== null,
      ),
    );
    const [profiles, vendorNames, staffNames, users] = await Promise.all([
      this.profiles.profilesOf(userIds),
      this.vendors.namesOf(rows.map((row) => row.vendorId)),
      this.staff.namesOf(staffIds),
      Promise.all(userIds.map((id) => this.users.findById(id))),
    ]);
    const staffOf = (id: string | null) =>
      id === null ? null : { id, name: staffNames.get(id) ?? '' };
    return Promise.all(
      rows.map(async (row, index) => {
        const order = await this.orders.execute(row.orderId);
        const refundable = (await this.refundable.execute(order)).total.halalas;
        return {
          id: row.id,
          number: `C-${row.number}`,
          reason: row.reason,
          priority: row.priority,
          status: row.status,
          text: row.text,
          photoUrls: await this.photos.linksOf(row.mediaIds),
          customer: {
            id: row.userId,
            name: profiles.get(row.userId)?.fullName ?? null,
            phone: users[index]?.phone ?? '',
          },
          order: {
            id: row.orderId,
            number: row.orderNumber,
            vendorId: row.vendorId,
            vendorName: vendorNames.get(row.vendorId)?.[language] ?? '',
            totalHalalas: order.total.halalas,
            refundableHalalas: refundable,
          },
          assignee: staffOf(row.assigneeId),
          replyToCustomer: row.replyToCustomer,
          note: row.note,
          refundHalalas: row.refundHalalas,
          refundDestination: row.refundDestination as
            (typeof REFUND_CHOICES)[number] | null,
          createdAt: row.createdAt,
          resolvedAt: row.resolvedAt,
          resolvedBy: staffOf(row.resolvedById),
        };
      }),
    );
  }
}
