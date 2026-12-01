import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import type { Prisma } from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapConstraintViolation } from '@infra/database/map-constraint-violation';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { Coupon } from '../domain/coupon.type';
import type { CouponListFilter } from '../domain/coupon-list-filter.type';
import type { CouponStatus } from '../domain/coupon-status.type';
import type { CouponUsage } from '../domain/coupon-usage.type';
import type { CouponUses } from '../domain/coupon-uses.type';
import type { NewCoupon } from '../domain/new-coupon.type';
import type { CouponRepository } from '../domain/ports/coupon.repository.port';
import type { RedemptionToRecord } from '../domain/redemption-to-record.type';
import { toCoupon } from './coupon.mapper';
import { liveRedemptions } from './live-redemptions';

/** The unique constraints a write can hit, by name (database.md 17a). */
const CODE_TAKEN = { coupons_code_key: ErrorCode.COUPON_CODE_TAKEN } as const;

/**
 * `CouponRepository` on tables `coupons` and `coupon_redemptions`. The code is stored
 * upper case, so `coupons_code_key` makes it unique in any case. A failed unique write
 * ends the transaction, which rejects with COUPON_CODE_TAKEN.
 */
@Injectable()
export class PrismaCouponRepository implements CouponRepository {
  constructor(
    private readonly db: DbContext,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async list(
    filter: CouponListFilter,
    now: Date,
    page: PageRequest,
  ): Promise<Page<Coupon>> {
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
    return { items: found.items.map(toCoupon), nextCursor: found.nextCursor };
  }

  async findById(id: string): Promise<Coupon | null> {
    const row = await this.query(() =>
      this.db.client.coupon.findUnique({ where: { id } }),
    );
    return row === null ? null : toCoupon(row);
  }

  async findByCode(code: string): Promise<Coupon | null> {
    const row = await this.query(() =>
      this.db.client.coupon.findUnique({ where: { code } }),
    );
    return row === null ? null : toCoupon(row);
  }

  async lockById(id: string): Promise<Coupon | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "coupons" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findById(id);
  }

  async lockByCode(code: string): Promise<Coupon | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "coupons" WHERE "code" = ${code} FOR UPDATE`,
    );
    return this.findByCode(code);
  }

  async create(coupon: NewCoupon): Promise<Coupon> {
    return toCoupon(
      await this.write(() =>
        this.db.client.coupon.create({ data: toData(coupon) }),
      ),
    );
  }

  async update(id: string, coupon: NewCoupon): Promise<void> {
    await this.write(() =>
      this.db.client.coupon.update({ where: { id }, data: toData(coupon) }),
    );
  }

  async usesOf(couponId: string, userId: string): Promise<CouponUses> {
    const where = { couponId, ...liveRedemptions(this.clock.now()) };
    const total = await this.query(() =>
      this.db.client.couponRedemption.count({ where }),
    );
    const byUser = await this.query(() =>
      this.db.client.couponRedemption.count({ where: { ...where, userId } }),
    );
    return { total, byUser };
  }

  async usageCounts(
    couponIds: readonly string[],
  ): Promise<Map<string, number>> {
    if (couponIds.length === 0) {
      return new Map();
    }
    const groups = await this.query(() =>
      this.db.client.couponRedemption.groupBy({
        by: ['couponId'],
        where: {
          couponId: { in: [...couponIds] },
          ...liveRedemptions(this.clock.now()),
        },
        _count: { _all: true },
      }),
    );
    return new Map(groups.map((group) => [group.couponId, group._count._all]));
  }

  async usageOf(couponId: string): Promise<CouponUsage> {
    const where = { couponId, ...liveRedemptions(this.clock.now()) };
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

  async recordRedemption(redemption: RedemptionToRecord): Promise<void> {
    await this.query(() =>
      this.db.client.couponRedemption.create({
        data: {
          couponId: redemption.couponId,
          userId: redemption.userId,
          orderId: redemption.orderId,
          discountHalalas: BigInt(redemption.discount.halalas),
        },
      }),
    );
  }

  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }

  private async write<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapConstraintViolation(error, CODE_TAKEN);
    }
  }
}

/** The coupons in `status` at `now`, as `couponStatusOf` decides it. */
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
