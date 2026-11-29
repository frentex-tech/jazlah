import { Money } from '@common/money/money';
import type { Coupon } from '../domain/coupon.type';
import type { CouponType } from '../domain/coupon-type.type';

/** A `coupons` row as both coupon services read it (the Prisma row has these fields). */
type CouponRow = Readonly<{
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
}>;

/** A `coupons` row as a coupon, amounts as `Money`. */
export function toCoupon(row: CouponRow): Coupon {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    value: row.value,
    maxDiscount:
      row.maxDiscountHalalas === null ? null : Money.of(row.maxDiscountHalalas),
    minOrder:
      row.minOrderHalalas === null ? null : Money.of(row.minOrderHalalas),
    vendorIds: row.vendorIds,
    categoryIds: row.categoryIds,
    startsAt: row.startsAt,
    endsAt: row.endsAt,
    usageLimit: row.usageLimit,
    perUserLimit: row.perUserLimit,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}
