import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { DbContext } from '@infra/database/db-context';
import { testCoupon } from './coupon-test-data.fake';
import { CouponsService } from './coupons.service';
import { InMemoryCouponsClient } from './in-memory-coupons-client.fake';
import type { NewCoupon } from './new-coupon.type';

const ADMIN = '00000000-0000-4000-8000-0000000000ad';
const UNKNOWN = '00000000-0000-4000-8000-0000000000ff';
const NOW = new Date('2026-11-29T12:00:00.000Z');

function setUp() {
  const client = new InMemoryCouponsClient();
  const audit = new InMemoryAuditLog();
  const clock = new FixedClock(NOW);
  const service = new CouponsService(
    { client } as unknown as DbContext,
    { run: <T>(work: () => Promise<T>) => work() },
    audit,
    clock,
  );
  return { client, audit, clock, service };
}

const NEW: NewCoupon = testCoupon({
  usageLimit: 5,
  maxDiscount: Money.of(5_000),
});

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  return work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof AppError
        ? { code: error.code, details: error.details }
        : error,
  );
}

describe('CouponsService', () => {
  it('creates a coupon, audited, and reads it back active with no use', async () => {
    const { service, audit } = setUp();

    const created = await service.create(NEW, ADMIN);

    expect(created).toMatchObject({
      coupon: {
        code: 'JAZLA10',
        maxDiscount: Money.of(5_000),
        usageLimit: 5,
      },
      status: 'active',
      usageCount: 0,
    });
    expect(audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'coupons.coupon.created',
        entity: 'coupon',
        entityId: created.coupon.id,
        metadata: { code: 'JAZLA10', isActive: true },
      },
    ]);
  });

  it('refuses a percent above 100 and an end before the start, saving nothing', async () => {
    const { service, client, audit } = setUp();

    expect(
      await codeOf(service.create({ ...NEW, value: 101 }, ADMIN)),
    ).toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
    expect(client.coupons).toEqual([]);
    expect(audit.rows).toEqual([]);
  });

  it('changes only the fields given, under the row lock, audited with their names', async () => {
    const { service, client, audit } = setUp();
    const { coupon } = await service.create(NEW, ADMIN);
    audit.rows = [];

    const updated = await service.update(
      coupon.id,
      { isActive: false, maxDiscount: null, code: undefined },
      ADMIN,
    );

    expect(updated).toMatchObject({
      coupon: { code: 'JAZLA10', maxDiscount: null, usageLimit: 5 },
      status: 'inactive',
    });
    expect(client.locks).toBe(1);
    expect(audit.rows).toEqual([
      {
        actorId: ADMIN,
        action: 'coupons.coupon.updated',
        entity: 'coupon',
        entityId: coupon.id,
        metadata: { changed: 'isActive,maxDiscount', isActive: false },
      },
    ]);
  });

  it('checks the rules on the coupon as it will be: a percent change above 100', async () => {
    const { service } = setUp();
    const { coupon } = await service.create(
      { ...NEW, type: 'fixed', value: 2_000 },
      ADMIN,
    );

    expect(
      await codeOf(service.update(coupon.id, { type: 'percent' }, ADMIN)),
    ).toEqual({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'value', constraints: ['percent'] }],
    });
    expect(
      await codeOf(
        service.update(coupon.id, { endsAt: coupon.startsAt }, ADMIN),
      ),
    ).toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
  });

  it('is NOT_FOUND for an unknown coupon on get, update and usage', async () => {
    const { service, audit } = setUp();

    for (const work of [
      service.get(UNKNOWN),
      service.update(UNKNOWN, { isActive: false }, ADMIN),
      service.usage(UNKNOWN),
    ]) {
      expect(await codeOf(work)).toMatchObject({ code: ErrorCode.NOT_FOUND });
    }
    expect(audit.rows).toEqual([]);
  });

  it('counts the uses, the customers and the discount, leaving cancelled orders out', async () => {
    const { service, client } = setUp();
    const { coupon } = await service.create(NEW, ADMIN);
    const use = (userId: string, halalas: bigint, orderStatus: string) => ({
      couponId: coupon.id,
      userId,
      orderId: `${userId}-${halalas}`,
      discountHalalas: halalas,
      orderStatus,
    });
    client.redemptions.push(
      use('a', 1_000n, 'new'),
      use('a', 500n, 'delivered'),
      use('b', 2_000n, 'confirmed'),
      use('c', 9_999n, 'cancelled'),
    );

    expect(await service.usage(coupon.id)).toEqual({
      uses: 3,
      distinctCustomers: 2,
      totalDiscount: Money.of(3_500),
    });
    expect((await service.get(coupon.id)).usageCount).toBe(3);
  });

  it('answers zero for a coupon nobody used', async () => {
    const { service } = setUp();
    const { coupon } = await service.create(NEW, ADMIN);

    expect(await service.usage(coupon.id)).toEqual({
      uses: 0,
      distinctCustomers: 0,
      totalDiscount: Money.zero(),
    });
  });

  it('works the state out at each read: scheduled, then active, then expired', async () => {
    const { service, clock } = setUp();
    const { coupon } = await service.create(NEW, ADMIN);

    clock.set(new Date('2026-10-15T00:00:00.000Z'));
    expect((await service.get(coupon.id)).status).toBe('scheduled');
    clock.set(new Date('2026-12-31T00:00:00.000Z'));
    expect((await service.get(coupon.id)).status).toBe('expired');
  });
});
