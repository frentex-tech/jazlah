import type { CouponType } from './coupon-type.type';

type CouponRow = {
  id: string;
  code: string;
  type: CouponType;
  value: number;
  maxDiscountHalalas: number | null;
  minOrderHalalas: number | null;
  vendorIds: string[];
  categoryIds: string[];
  startsAt: Date;
  endsAt: Date;
  usageLimit: number | null;
  perUserLimit: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type RedemptionRow = {
  couponId: string;
  userId: string;
  orderId: string;
  discountHalalas: bigint;
  /** The order's status, for the "not cancelled" filter. */
  orderStatus: string;
};

type RedemptionWhere = {
  couponId?: string | { in: string[] };
  userId?: string;
  order?: { status: { not: string } };
};

/**
 * The part of the Prisma client the two coupon services use, in memory, for their unit
 * tests (excluded from the build): coupons by id or code, redemptions with their
 * order's status, the count, group and sum they read. `locks` counts the row locks. The
 * unique code is the database's (proven by the e2e suite).
 */
export class InMemoryCouponsClient {
  coupons: CouponRow[] = [];
  redemptions: RedemptionRow[] = [];
  locks = 0;
  private nextId = 1;

  readonly coupon = {
    findUnique: ({
      where,
    }: {
      where: { id?: string; code?: string };
    }): Promise<CouponRow | null> =>
      Promise.resolve(
        this.coupons.find(
          (row) =>
            (where.id === undefined || row.id === where.id) &&
            (where.code === undefined || row.code === where.code),
        ) ?? null,
      ),
    create: ({
      data,
    }: {
      data: Omit<CouponRow, 'id' | 'createdAt' | 'updatedAt'>;
    }): Promise<{ id: string }> => {
      const at = new Date(Date.UTC(2026, 9, 1, 0, 0, this.nextId));
      const id = `00000000-0000-4000-8000-${String(this.nextId++).padStart(12, '0')}`;
      this.coupons.push({ ...data, id, createdAt: at, updatedAt: at });
      return Promise.resolve({ id });
    },
    update: ({
      where,
      data,
    }: {
      where: { id: string };
      data: Omit<CouponRow, 'id' | 'createdAt' | 'updatedAt'>;
    }): Promise<void> => {
      this.coupons = this.coupons.map((row) =>
        row.id === where.id ? { ...row, ...data } : row,
      );
      return Promise.resolve();
    },
  };

  readonly couponRedemption = {
    count: ({ where }: { where: RedemptionWhere }): Promise<number> =>
      Promise.resolve(this.matching(where).length),
    create: ({
      data,
    }: {
      data: Omit<RedemptionRow, 'orderStatus'>;
    }): Promise<void> => {
      this.redemptions.push({ ...data, orderStatus: 'new' });
      return Promise.resolve();
    },
    aggregate: ({ where }: { where: RedemptionWhere }) => {
      const rows = this.matching(where);
      return Promise.resolve({
        _count: { _all: rows.length },
        _sum: {
          discountHalalas:
            rows.length === 0
              ? null
              : rows.reduce((sum, row) => sum + row.discountHalalas, 0n),
        },
      });
    },
    groupBy: ({
      by,
      where,
    }: {
      by: ['couponId'] | ['userId'];
      where: RedemptionWhere;
    }) => {
      const key = by[0];
      const groups = new Map<string, number>();
      for (const row of this.matching(where)) {
        groups.set(row[key], (groups.get(row[key]) ?? 0) + 1);
      }
      return Promise.resolve(
        [...groups].map(([value, count]) => ({
          couponId: value,
          userId: value,
          _count: { _all: count },
        })),
      );
    },
  };

  /** A `SELECT … FOR UPDATE`: counted, nothing returned. */
  $queryRaw(): Promise<unknown[]> {
    this.locks += 1;
    return Promise.resolve([]);
  }

  private matching(where: RedemptionWhere): RedemptionRow[] {
    return this.redemptions.filter(
      (row) =>
        (where.couponId === undefined ||
          (typeof where.couponId === 'string'
            ? row.couponId === where.couponId
            : where.couponId.in.includes(row.couponId))) &&
        (where.userId === undefined || row.userId === where.userId) &&
        (where.order === undefined ||
          row.orderStatus !== where.order.status.not),
    );
  }
}
