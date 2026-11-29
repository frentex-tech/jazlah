import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases } from './coupons-use-cases.fake';
import type { NewCoupon } from '../domain/new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';
const NEW: NewCoupon = testCoupon({
  usageLimit: 5,
  maxDiscount: Money.of(5_000),
});

async function refusal(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AppError
        ? { code: error.code, details: error.details }
        : error,
  );
}

describe('UpdateCouponUseCase', () => {
  it('changes only the fields given, under the row lock, audited with their names', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(NEW, ADMIN);
    kit.audit.rows = [];

    const updated = await kit.update.execute(
      coupon.id,
      { isActive: false, maxDiscount: null, code: undefined },
      ADMIN,
    );

    expect(updated).toMatchObject({
      coupon: { code: 'JAZLA10', maxDiscount: null, usageLimit: 5 },
      status: 'inactive',
    });
    expect(kit.coupons.locks).toBe(1);
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'coupons.coupon.updated',
        entity: 'coupon',
        entityId: coupon.id,
        metadata: { changed: 'isActive,maxDiscount', isActive: false },
      },
    ]);
  });

  it('checks the rules on the coupon as it will be', async () => {
    const kit = buildCouponsUseCases();
    const { coupon } = await kit.create.execute(
      { ...NEW, type: 'fixed', value: 2_000, maxDiscount: null },
      ADMIN,
    );

    expect(
      await refusal(kit.update.execute(coupon.id, { type: 'percent' }, ADMIN)),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'value', constraints: ['percent'] }],
    });
    expect(
      await refusal(
        kit.update.execute(coupon.id, { endsAt: coupon.startsAt }, ADMIN),
      ),
    ).toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
    expect((await kit.get.execute(coupon.id)).coupon.type).toBe('fixed');
  });

  it('is NOT_FOUND for an unknown coupon and COUPON_CODE_TAKEN for another’s code, nothing audited', async () => {
    const kit = buildCouponsUseCases();
    await kit.create.execute(NEW, ADMIN);
    const other = await kit.create.execute({ ...NEW, code: 'OTHER' }, ADMIN);
    kit.audit.rows = [];

    expect(
      await refusal(kit.update.execute(UNKNOWN, { isActive: false }, ADMIN)),
    ).toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(
      await refusal(
        kit.update.execute(other.coupon.id, { code: 'JAZLA10' }, ADMIN),
      ),
    ).toMatchObject({ code: ErrorCode.COUPON_CODE_TAKEN });
    expect(kit.audit.rows).toEqual([]);
  });
});
