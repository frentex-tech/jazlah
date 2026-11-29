import { Money } from '@common/money/money';
import type { CouponChanges } from '../domain/coupon-changes.type';
import type { UpdateCouponDto } from './dto/update-coupon.dto';

/** A validated change body as coupon changes: a field left out stays undefined, null stays null. */
export function toCouponChanges(body: UpdateCouponDto): CouponChanges {
  const money = (halalas: number | null | undefined) =>
    halalas === undefined
      ? undefined
      : halalas === null
        ? null
        : Money.of(halalas);
  return {
    code: body.code?.toUpperCase(),
    type: body.type,
    value: body.value,
    maxDiscount: money(body.maxDiscountHalalas),
    minOrder: money(body.minOrderHalalas),
    vendorIds: body.vendorIds,
    categoryIds: body.categoryIds,
    startsAt: body.startsAt === undefined ? undefined : new Date(body.startsAt),
    endsAt: body.endsAt === undefined ? undefined : new Date(body.endsAt),
    usageLimit: body.usageLimit,
    perUserLimit: body.perUserLimit,
    isActive: body.isActive,
  };
}
