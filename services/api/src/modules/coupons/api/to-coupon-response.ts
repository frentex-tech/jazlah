import type { AdminCoupon } from '../domain/admin-coupon.type';
import type { CouponResponseDto } from './dto/coupon-response.dto';

/** A coupon as admins see it. */
export function toCouponResponse({
  coupon,
  status,
  usageCount,
}: AdminCoupon): CouponResponseDto {
  return {
    id: coupon.id,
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
    status,
    usageCount,
    createdAt: coupon.createdAt,
    updatedAt: coupon.updatedAt,
  };
}
