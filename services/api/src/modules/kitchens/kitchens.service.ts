import { Inject, Injectable } from '@nestjs/common';
import type { KitchenDirectory } from '@common/auth/kitchen-directory.interface';
import type { KitchenSummary } from '@common/auth/kitchen-summary.type';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  InvalidatePublicCatalogUseCase,
  ReadDishesUseCase,
} from '@modules/catalog';
import { CoverageService } from '@modules/coverage';
import { FeatureFlagsService } from '@modules/settings';
import { UsersService } from '@modules/users';
import type { CreateKitchenDto } from './dto/create-kitchen.dto';
import type { KitchenPageResponseDto } from './dto/kitchen-page-response.dto';
import type { KitchenResponseDto } from './dto/kitchen-response.dto';
import type { ListKitchensQueryDto } from './dto/list-kitchens-query.dto';
import type { UpdateKitchenDto } from './dto/update-kitchen.dto';
import { KITCHENS_AUDIT } from './kitchen-audit-actions.constants';
import { kitchenChangeActions } from './kitchen-change-actions';
import { kitchenStaffingOf } from './kitchen-staffing-of';
import type { KitchenStatus } from './kitchen-status.type';

/** The unique indexes on lower(name) (migration 20261223000100), by the field they guard. */
const NAME_INDEXES: Readonly<Record<string, 'ar' | 'en'>> = {
  kitchens_name_ar_key: 'ar',
  kitchens_name_en_key: 'en',
};

/** What a kitchen response is built from: the row with its zone and dish ids and today's load. */
type KitchenRow = Readonly<{
  id: string;
  nameAr: string;
  nameEn: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
  dailyCapacity: number;
  status: KitchenStatus;
  createdAt: Date;
  updatedAt: Date;
  zones: readonly { zoneId: string }[];
  dishes: readonly { dishId: string }[];
  dayLoads: readonly { booked: number }[];
}>;

/**
 * The contracted kitchens (tables `kitchens`, `kitchen_zones`, `kitchen_dishes`; KIT-API-1,
 * contract kitchens.md §5.2): admins' list and changes, each audited, and the kitchen a
 * kitchen user's `me` names (KitchenDirectory). Zone names come from the coverage module,
 * dish names and servings from the catalog (`ReadDishesUseCase`), users from the users
 * module; `todayLoad` is the kitchen's `kitchen_day_loads` row of today's Riyadh day.
 * Names are unique per language whatever the case: KITCHEN_NAME_TAKEN with
 * `details.field`. Unknown zone or dish ids: NOT_FOUND with `details.field`.
 */
@Injectable()
export class KitchensService implements KitchenDirectory {
  constructor(
    private readonly db: DbContext,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly audit: AuditLogWriter,
    private readonly coverage: CoverageService,
    private readonly dishes: ReadDishesUseCase,
    private readonly invalidateCatalog: InvalidatePublicCatalogUseCase,
    private readonly users: UsersService,
    private readonly flags: FeatureFlagsService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /**
   * One page by Arabic name, then id (index `kitchens_status_name_ar_id_idx`).
   * shortcut: the shared cursor holds the last kitchen's id, and the page starts after its
   * current name, so renaming that kitchen between two pages can skip or repeat rows;
   * give the cursor a sort key if kitchens ever number in the hundreds.
   */
  async list(query: ListKitchensQueryDto): Promise<KitchenPageResponseDto> {
    const page = toPageRequest(query);
    const after =
      page.cursor === null
        ? null
        : await this.query(() =>
            this.db.client.kitchen.findUnique({
              where: { id: page.cursor?.id },
              select: { id: true, nameAr: true },
            }),
          );
    const rows = await this.query(() =>
      this.db.client.kitchen.findMany({
        where: {
          ...(query.status === undefined ? {} : { status: query.status }),
          ...(after === null
            ? {}
            : {
                OR: [
                  { nameAr: { gt: after.nameAr } },
                  { nameAr: after.nameAr, id: { gt: after.id } },
                ],
              }),
        },
        orderBy: [{ nameAr: 'asc' }, { id: 'asc' }],
        take: page.limit + 1,
        include: this.include(),
      }),
    );
    const kitchens = toPage(rows, page.limit);
    return {
      items: await this.toResponses(kitchens.items),
      nextCursor: toNextCursor(kitchens),
    };
  }

  /** One kitchen, or NOT_FOUND. */
  async get(id: string): Promise<KitchenResponseDto> {
    const row = await this.query(() =>
      this.db.client.kitchen.findUnique({
        where: { id },
        include: this.include(),
      }),
    );
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return (await this.toResponses([row]))[0];
  }

  /** Adds a kitchen, audited. */
  async create(
    body: CreateKitchenDto,
    actorId: string,
  ): Promise<KitchenResponseDto> {
    await this.assertKnown(body.zoneIds, body.dishIds);
    const status = body.status ?? 'active';
    const id = await this.transactions.run(async () => {
      const created = await this.write(() =>
        this.db.client.kitchen.create({
          data: {
            nameAr: body.name.ar,
            nameEn: body.name.en,
            city: body.city,
            address: body.address,
            latitude: body.location.lat,
            longitude: body.location.lng,
            phone: body.phone ?? null,
            dailyCapacity: body.dailyCapacity,
            status,
            zones: { create: body.zoneIds.map((zoneId) => ({ zoneId })) },
            dishes: { create: body.dishIds.map((dishId) => ({ dishId })) },
          },
          select: { id: true },
        }),
      );
      await this.audit.write({
        actorId,
        ...KITCHENS_AUDIT.kitchenCreated,
        entityId: created.id,
        entityLabel: body.name.ar,
        metadata: { status, dailyCapacity: body.dailyCapacity },
      });
      return created.id;
    });
    // A kitchen decides which cook dishes are available (QA KIT-1), as a product write.
    await this.invalidateCatalog.execute();
    return this.get(id);
  }

  /**
   * Changes the fields sent, audited (`updated`, and `paused` or `resumed` for a status
   * change). `zoneIds` and `dishIds` replace the lists. NOT_FOUND for an unknown id.
   */
  async update(
    id: string,
    body: UpdateKitchenDto,
    actorId: string,
  ): Promise<KitchenResponseDto> {
    await this.assertKnown(body.zoneIds ?? [], body.dishIds ?? []);
    await this.transactions.run(async () => {
      const before = await this.lock(id);
      await this.write(() =>
        this.db.client.kitchen.update({
          where: { id },
          data: {
            nameAr: body.name?.ar,
            nameEn: body.name?.en,
            city: body.city,
            address: body.address,
            latitude: body.location?.lat,
            longitude: body.location?.lng,
            phone: body.phone,
            dailyCapacity: body.dailyCapacity,
            status: body.status,
          },
        }),
      );
      const { zoneIds, dishIds } = body;
      if (zoneIds !== undefined) {
        await this.query(async () => {
          await this.db.client.kitchenZone.deleteMany({
            where: { kitchenId: id },
          });
          await this.db.client.kitchenZone.createMany({
            data: zoneIds.map((zoneId) => ({ kitchenId: id, zoneId })),
          });
        });
      }
      if (dishIds !== undefined) {
        await this.query(async () => {
          await this.db.client.kitchenDish.deleteMany({
            where: { kitchenId: id },
          });
          await this.db.client.kitchenDish.createMany({
            data: dishIds.map((dishId) => ({ kitchenId: id, dishId })),
          });
        });
      }
      const changed = Object.entries(body)
        .filter(([, value]) => value !== undefined)
        .map(([field]) => field);
      const after = body.status ?? before.status;
      for (const action of kitchenChangeActions(
        changed,
        before.status,
        after,
      )) {
        await this.audit.write({
          actorId,
          ...action,
          entityId: id,
          entityLabel: body.name?.ar ?? before.nameAr,
          metadata: { changed: changed.join(','), status: after },
        });
      }
    });
    await this.invalidateCatalog.execute();
    return this.get(id);
  }

  /** The kitchen a kitchen user works for; null for none, and while the `kitchens` flag is off (D-10). */
  async kitchenOf(kitchenId: string): Promise<KitchenSummary | null> {
    if (!(await this.flags.isEnabled('kitchens'))) {
      return null;
    }
    const row = await this.query(() =>
      this.db.client.kitchen.findUnique({
        where: { id: kitchenId },
        select: { id: true, nameAr: true, nameEn: true, status: true },
      }),
    );
    return row === null
      ? null
      : {
          id: row.id,
          name: { ar: row.nameAr, en: row.nameEn },
          status: row.status,
        };
  }

  /** NOT_FOUND unless the kitchen exists; for the kitchen users. */
  async assertExists(id: string): Promise<void> {
    const row = await this.query(() =>
      this.db.client.kitchen.findUnique({
        where: { id },
        select: { id: true },
      }),
    );
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
  }

  /** Locks the kitchen's row for the rest of the transaction; NOT_FOUND when there is none. */
  async lock(id: string): Promise<{ status: KitchenStatus; nameAr: string }> {
    const rows = await this.query(
      () => this.db.client.$queryRaw<
        { status: KitchenStatus; nameAr: string }[]
      >`
        SELECT "status"::text AS "status", "name_ar" AS "nameAr" FROM "kitchens"
        WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    const row = rows[0];
    if (row === undefined) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return row;
  }

  /** NOT_FOUND, naming the field, for a zone or dish id that does not exist. */
  private async assertKnown(
    zoneIds: readonly string[],
    dishIds: readonly string[],
  ): Promise<void> {
    const zones = await this.coverage.zoneNamesOf(zoneIds);
    if (zoneIds.some((zoneId) => !zones.has(zoneId))) {
      throw new AppError(ErrorCode.NOT_FOUND, {
        details: { field: 'zoneIds' },
      });
    }
    const dishes =
      dishIds.length === 0 ? [] : await this.dishes.execute(dishIds);
    const known = new Set(dishes.map((dish) => dish.id));
    if (dishIds.some((dishId) => !known.has(dishId))) {
      throw new AppError(ErrorCode.NOT_FOUND, {
        details: { field: 'dishIds' },
      });
    }
  }

  private include() {
    const today = RiyadhCalendar.dateOf(this.clock.now());
    return {
      zones: { select: { zoneId: true }, orderBy: { zoneId: 'asc' } },
      dishes: { select: { dishId: true }, orderBy: { dishId: 'asc' } },
      dayLoads: {
        where: { date: new Date(`${today}T00:00:00.000Z`) },
        select: { booked: true },
      },
    } as const;
  }

  private async toResponses(
    rows: readonly KitchenRow[],
  ): Promise<KitchenResponseDto[]> {
    const zoneIds = [
      ...new Set(rows.flatMap((row) => row.zones.map((zone) => zone.zoneId))),
    ];
    const dishIds = [
      ...new Set(rows.flatMap((row) => row.dishes.map((dish) => dish.dishId))),
    ];
    const [zoneNames, dishes, accesses] = await Promise.all([
      this.coverage.zoneNamesOf(zoneIds),
      dishIds.length === 0 ? [] : this.dishes.execute(dishIds),
      this.users.kitchenAccessesOf(rows.map((row) => row.id)),
    ]);
    const dishById = new Map(dishes.map((dish) => [dish.id, dish]));
    return rows.map((row) => {
      const todayLoad = row.dayLoads[0]?.booked ?? 0;
      return {
        id: row.id,
        name: { ar: row.nameAr, en: row.nameEn },
        city: row.city,
        address: row.address,
        location: { lat: row.latitude, lng: row.longitude },
        phone: row.phone,
        zones: row.zones.flatMap(({ zoneId }) => {
          const name = zoneNames.get(zoneId);
          return name === undefined ? [] : [{ id: zoneId, name: { ...name } }];
        }),
        dishes: row.dishes.flatMap(({ dishId }) => {
          const dish = dishById.get(dishId);
          return dish === undefined
            ? []
            : [
                {
                  id: dish.id,
                  name: { ...dish.name },
                  servesPeople: dish.servesPeople,
                  isActive: dish.isActive,
                },
              ];
        }),
        dailyCapacity: row.dailyCapacity,
        todayLoad,
        isFullToday: todayLoad >= row.dailyCapacity,
        status: row.status,
        ...kitchenStaffingOf(
          accesses.filter((access) => access.kitchenId === row.id),
        ),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });
  }

  /** A write that may meet a name index: KITCHEN_NAME_TAKEN with `details.field`. */
  private async write<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      if (error instanceof AppError) throw error;
      try {
        mapPrismaError(error);
      } catch (mapped) {
        const field = nameFieldOf(mapped);
        if (field !== undefined) {
          throw new AppError(ErrorCode.KITCHEN_NAME_TAKEN, {
            details: { field },
            cause: error,
          });
        }
        throw mapped;
      }
    }
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

/** The name field a CONFLICT on a kitchens name index guards, if it is one. */
function nameFieldOf(error: unknown): 'ar' | 'en' | undefined {
  if (!(error instanceof AppError) || error.code !== ErrorCode.CONFLICT) {
    return undefined;
  }
  const details: unknown = error.details;
  return typeof details === 'object' &&
    details !== null &&
    'constraint' in details &&
    typeof details.constraint === 'string' &&
    Object.hasOwn(NAME_INDEXES, details.constraint)
    ? NAME_INDEXES[details.constraint]
    : undefined;
}
