import { SEED_COUPONS } from './data/coupons.constants';
import type { SeedContext } from './seed-context.type';
import { seedTime } from './seed-time';

/** The demo coupons run from the seed epoch to the end of 2030 (no calendar logic: fixed UTC instants). */
const ENDS_AT = new Date('2030-12-31T21:00:00.000Z');

/**
 * The demo coupons (`SEED_COUPONS`), each inserted only when its code is free
 * (`createMany` with `skipDuplicates` on `coupons_code_key`): a coupon an admin changed
 * or switched off stays as they left it.
 */
export async function seedCoupons(context: SeedContext): Promise<void> {
  const { db, tally } = context;
  for (const [index, coupon] of SEED_COUPONS.entries()) {
    const { count } = await db.client.coupon.createMany({
      data: [
        {
          code: coupon.code,
          type: coupon.type,
          value: coupon.value,
          maxDiscountHalalas: coupon.maxDiscountHalalas,
          minOrderHalalas: null,
          vendorIds: [],
          categoryIds: [],
          startsAt: seedTime(0),
          endsAt: ENDS_AT,
          usageLimit: null,
          perUserLimit: null,
          isActive: true,
          createdAt: seedTime(300 + index),
        },
      ],
      skipDuplicates: true,
    });
    tally.one('coupons', count === 1);
  }
}
