import { Money } from '@common/money/money';
import type { CreateCouponDto } from './dto/create-coupon.dto';
import type { NewCoupon } from '../domain/new-coupon.type';

/** A validated create body as a coupon: the code upper case, amounts as `Money`, instants as dates. */
export function toNewCoupon(body: CreateCouponDto): NewCoupon {
  return {
    code: body.code.toUpperCase(),
    type: body.type,
    value: body.value,
    maxDiscount:
      body.maxDiscountHalalas === null
        ? null
        : Money.of(body.maxDiscountHalalas),
    minOrder:
      body.minOrderHalalas === null ? null : Money.of(body.minOrderHalalas),
    vendorIds: body.vendorIds,
    categoryIds: body.categoryIds,
    startsAt: new Date(body.startsAt),
    endsAt: new Date(body.endsAt),
    usageLimit: body.usageLimit,
    perUserLimit: body.perUserLimit,
    isActive: body.isActive,
  };
}
