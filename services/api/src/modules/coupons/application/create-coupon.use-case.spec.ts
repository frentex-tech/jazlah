import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { AppError } from '@common/errors/app-error';
import { testCoupon } from '../domain/fakes/coupon-test-data.fake';
import { buildCouponsUseCases } from './coupons-use-cases.fake';
import type { NewCoupon } from '../domain/new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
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

describe('CreateCouponUseCase', () => {
  it('saves the coupon, audited, active with no use', async () => {
    const kit = buildCouponsUseCases();

    const created = await kit.create.execute(NEW, ADMIN);

    expect(created).toMatchObject({
      coupon: { code: 'JAZLA10', maxDiscount: Money.of(5_000), usageLimit: 5 },
      status: 'active',
      usageCount: 0,
    });
    expect(kit.audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'coupons.coupon.created',
        entity: 'coupon',
        entityId: created.coupon.id,
        metadata: { code: 'JAZLA10', isActive: true },
      },
    ]);
  });

  it('refuses broken terms, saving and auditing nothing', async () => {
    const kit = buildCouponsUseCases();

    expect(
      await refusal(kit.create.execute({ ...NEW, value: 101 }, ADMIN)),
    ).toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
    expect(
      await refusal(
        kit.create.execute({ ...NEW, type: 'fixed', value: 2_000 }, ADMIN),
      ),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [
        { field: 'maxDiscountHalalas', constraints: ['fixedHasNoCap'] },
      ],
    });
    expect(kit.coupons.rows).toEqual([]);
    expect(kit.audit.rows).toEqual([]);
  });

  it('refuses a code in use: COUPON_CODE_TAKEN, nothing audited', async () => {
    const kit = buildCouponsUseCases();
    await kit.create.execute(NEW, ADMIN);
    kit.audit.rows = [];

    expect(await refusal(kit.create.execute(NEW, ADMIN))).toMatchObject({
      code: ErrorCode.COUPON_CODE_TAKEN,
    });
    expect(kit.coupons.rows).toHaveLength(1);
    expect(kit.audit.rows).toEqual([]);
  });
});
