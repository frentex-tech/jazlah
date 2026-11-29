import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Coupon } from '../coupon.type';
import type { CouponListFilter } from '../coupon-list-filter.type';
import type { CouponUsage } from '../coupon-usage.type';
import type { CouponUses } from '../coupon-uses.type';
import type { NewCoupon } from '../new-coupon.type';
import type { RedemptionToRecord } from '../redemption-to-record.type';

export const COUPON_REPOSITORY = Symbol('COUPON_REPOSITORY');

/**
 * Where coupons and their uses are kept (tables `coupons`, `coupon_redemptions`). A use
 * counts while its order is not cancelled; every count and sum here counts only those.
 */
export interface CouponRepository {
  /** One page, newest first, in the state `filter.status` has at `now` and containing `filter.q` (upper case). */
  list(
    filter: CouponListFilter,
    now: Date,
    page: PageRequest,
  ): Promise<Page<Coupon>>;

  findById(id: string): Promise<Coupon | null>;

  /** By its code, upper case. */
  findByCode(code: string): Promise<Coupon | null>;

  /** The coupon with its row locked for the rest of the transaction (`SELECT … FOR UPDATE`); null for none. */
  lockById(id: string): Promise<Coupon | null>;

  /** As `lockById`, by its code, upper case. */
  lockByCode(code: string): Promise<Coupon | null>;

  /** Saves a new coupon; COUPON_CODE_TAKEN for a code in use. */
  create(coupon: NewCoupon): Promise<Coupon>;

  /** Saves the coupon as given; COUPON_CODE_TAKEN for a code in use. Call after `lockById`. */
  update(id: string, coupon: NewCoupon): Promise<void>;

  /** The uses of a coupon, in all and by one customer. */
  usesOf(couponId: string, userId: string): Promise<CouponUses>;

  /** The uses per coupon, for the given coupons (absent: none). */
  usageCounts(couponIds: readonly string[]): Promise<Map<string, number>>;

  /** How a coupon was used. */
  usageOf(couponId: string): Promise<CouponUsage>;

  /** Records one order's use. Call after `lockByCode`, in the order's transaction. */
  recordRedemption(redemption: RedemptionToRecord): Promise<void>;
}
