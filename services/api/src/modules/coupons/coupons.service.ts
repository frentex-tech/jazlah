import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapConstraintViolation } from '@infra/database/map-constraint-violation';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { AdminCoupon } from './admin-coupon.type';
import { assertCouponTerms } from './assert-coupon-terms';
import { COUPON_AUDIT } from './coupon-audit-actions.constants';
import type { CouponChanges } from './coupon-changes.type';
import type { CouponListFilter } from './coupon-list-filter.type';
import type { CouponStatus } from './coupon-status.type';
import { couponStatusOf } from './coupon-status-of';
import type { CouponUsage } from './coupon-usage.type';
import { LIVE_REDEMPTIONS } from './live-redemptions.constants';
import type { NewCoupon } from './new-coupon.type';
import { toCoupon } from './to-coupon';

/** The unique constraints admins can hit, by name (database.md 17a). */
const CODE_TAKEN = { coupons_code_key: ErrorCode.COUPON_CODE_TAKEN } as const;

/**
 * The admins' coupons (CRT-API-3, FR-ADM-09): the list, one coupon, its usage, and
 * changes. A code is stored upper case, so `coupons_code_key` makes it unique in any
 * case (COUPON_CODE_TAKEN). A coupon is never deleted: `isActive: false` switches it
 * off. Every change is audited in its transaction. The state (`couponStatusOf`) and the
 * use counts are worked out on every read; uses count orders that are not cancelled.
 */
@Injectable()
export class CouponsService {
  constructor(
    private readonly db: DbContext,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** One page, newest first, by state and part of the code. */
  async list(
    filter: CouponListFilter,
    page: PageRequest,
  ): Promise<Page<AdminCoupon>> {
    const now = this.clock.now();
    const rows = await this.query(() =>
      this.db.client.coupon.findMany({
        where: {
          ...keysetAfter(page.cursor),
          // Under AND, so they never meet the OR of keysetAfter.
          AND: [
            filter.status === undefined
              ? {}
              : statusCondition(filter.status, now),
            filter.q === undefined
              ? {}
              : {
                  code: {
                    contains: escapeLikePattern(filter.q.toUpperCase()),
                  },
                },
          ],
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    const counts = await this.usageCounts(found.items.map((row) => row.id));
    return {
      items: found.items.map((row) => {
        const coupon = toCoupon(row);
        return {
          coupon,
          status: couponStatusOf(coupon, now),
          usageCount: counts.get(row.id) ?? 0,
        };
      }),
      nextCursor: found.nextCursor,
    };
  }

  /** One coupon, or NOT_FOUND. */
  async get(id: string): Promise<AdminCoupon> {
    const row = await this.query(() =>
      this.db.client.coupon.findUnique({ where: { id } }),
    );
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    const coupon = toCoupon(row);
    const counts = await this.usageCounts([id]);
    return {
      coupon,
      status: couponStatusOf(coupon, this.clock.now()),
      usageCount: counts.get(id) ?? 0,
    };
  }

  /** How a coupon was used; NOT_FOUND for an unknown one. */
  async usage(id: string): Promise<CouponUsage> {
    await this.get(id);
    const where = { couponId: id, ...LIVE_REDEMPTIONS };
    const sums = await this.query(() =>
      this.db.client.couponRedemption.aggregate({
        where,
        _count: { _all: true },
        _sum: { discountHalalas: true },
      }),
    );
    const customers = await this.query(() =>
      this.db.client.couponRedemption.groupBy({ by: ['userId'], where }),
    );
    return {
      uses: sums._count._all,
      distinctCustomers: customers.length,
      totalDiscount: Money.of(Number(sums._sum.discountHalalas ?? 0n)),
    };
  }

  /** Adds a coupon, audited. VALIDATION_FAILED (`percent`, `endBeforeStart`); COUPON_CODE_TAKEN. */
  async create(coupon: NewCoupon, actorId: string): Promise<AdminCoupon> {
    assertCouponTerms(coupon);
    const id = await this.transactions.run(async () => {
      const { id: created } = await this.write(() =>
        this.db.client.coupon.create({
          data: toData(coupon),
          select: { id: true },
        }),
      );
      await this.audit.write({
        actorId,
        ...COUPON_AUDIT.created,
        entityId: created,
        metadata: { code: coupon.code, isActive: coupon.isActive },
      });
      return created;
    });
    return this.get(id);
  }

  /**
   * Changes the fields given, under the coupon's row lock, audited; the rules are
   * checked on the coupon as it will be. NOT_FOUND; VALIDATION_FAILED; COUPON_CODE_TAKEN.
   */
  async update(
    id: string,
    changes: CouponChanges,
    actorId: string,
  ): Promise<AdminCoupon> {
    await this.transactions.run(async () => {
      await this.query(
        () => this.db.client.$queryRaw`
          SELECT "id" FROM "coupons" WHERE "id" = ${id}::uuid FOR UPDATE`,
      );
      const { coupon } = await this.get(id);
      const next = withChanges(coupon, changes);
      assertCouponTerms(next);
      await this.write(() =>
        this.db.client.coupon.update({ where: { id }, data: toData(next) }),
      );
      await this.audit.write({
        actorId,
        ...COUPON_AUDIT.updated,
        entityId: id,
        metadata: {
          changed: Object.keys(changes)
            .filter((key) => changes[key as keyof CouponChanges] !== undefined)
            .sort()
            .join(','),
          isActive: changes.isActive ?? null,
        },
      });
    });
    return this.get(id);
  }

  /** Orders not cancelled per coupon, for the given coupons. */
  private async usageCounts(
    couponIds: readonly string[],
  ): Promise<Map<string, number>> {
    if (couponIds.length === 0) {
      return new Map();
    }
    const groups = await this.query(() =>
      this.db.client.couponRedemption.groupBy({
        by: ['couponId'],
        where: { couponId: { in: [...couponIds] }, ...LIVE_REDEMPTIONS },
        _count: { _all: true },
      }),
    );
    return new Map(groups.map((group) => [group.couponId, group._count._all]));
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** A write that may hit the unique code (the failed statement ends the transaction, which rejects with COUPON_CODE_TAKEN). */
  private async write<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapConstraintViolation(error, CODE_TAKEN);
    }
  }
}

/** The coupons in `status` at `now` (as `couponStatusOf` decides it). */
function statusCondition(
  status: CouponStatus,
  now: Date,
): Prisma.CouponWhereInput {
  switch (status) {
    case 'inactive':
      return { isActive: false };
    case 'scheduled':
      return { isActive: true, startsAt: { gt: now } };
    case 'expired':
      return { isActive: true, startsAt: { lte: now }, endsAt: { lte: now } };
    case 'active':
      return { isActive: true, startsAt: { lte: now }, endsAt: { gt: now } };
  }
}

/** The coupon with the changes given; a field left undefined keeps its value (null is a value). */
function withChanges(coupon: NewCoupon, changes: CouponChanges): NewCoupon {
  const keep = <K extends keyof NewCoupon>(key: K): NewCoupon[K] => {
    const value = changes[key];
    return value === undefined ? coupon[key] : value;
  };
  return {
    code: keep('code'),
    type: keep('type'),
    value: keep('value'),
    maxDiscount: keep('maxDiscount'),
    minOrder: keep('minOrder'),
    vendorIds: keep('vendorIds'),
    categoryIds: keep('categoryIds'),
    startsAt: keep('startsAt'),
    endsAt: keep('endsAt'),
    usageLimit: keep('usageLimit'),
    perUserLimit: keep('perUserLimit'),
    isActive: keep('isActive'),
  };
}

/** A coupon as its columns. */
function toData(coupon: NewCoupon) {
  return {
    code: coupon.code,
    type: coupon.type,
    value: coupon.value,
    maxDiscountHalalas: coupon.maxDiscount?.halalas ?? null,
    minOrderHalalas: coupon.minOrder?.halalas ?? null,
    vendorIds: [...coupon.vendorIds],
    categoryIds: [...coupon.categoryIds],
    startsAt: coupon.startsAt,
    endsAt: coupon.endsAt,
    usageLimit: coupon.usageLimit,
    perUserLimit: coupon.perUserLimit,
    isActive: coupon.isActive,
  } satisfies Prisma.CouponCreateInput;
}
