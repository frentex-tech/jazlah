import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const SUNDAY = new Date('2026-12-20T09:00:00.000Z');
const HELD = '44444444-4444-4444-8444-444444444444';

async function withSale(recordedAt = '2026-12-19T09:00:00.000Z') {
  const kit = buildFinanceUseCases();
  kit.ledger.now = new Date(recordedAt);
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  await kit.accrue.execute('a');
  return kit;
}

describe('SchedulePayoutsUseCase', () => {
  it('pays the balance on the payout day, from the store’s first entry (QA R-M-4), once', async () => {
    const kit = await withSale();
    kit.clock.set(SUNDAY);

    await kit.schedule.execute();
    await kit.schedule.execute();

    expect(kit.payouts.rows).toEqual([
      expect.objectContaining({
        vendorId: FINANCE_VENDOR_ID,
        number: 'P-0001',
        status: 'scheduled',
        periodStart: '2026-12-19',
        periodEnd: '2026-12-19',
        scheduledFor: '2026-12-20',
      }),
    ]);
    expect(kit.payouts.rows[0]?.amount.halalas).toBe(56320);
  });

  it('rolls over a balance below the minimum payout and pays one equal to it (#750)', async () => {
    const kit = await withSale();
    kit.clock.set(SUNDAY);
    // Sale net is 56320 halalas: above it -> rolls over (no payout).
    kit.settings.settings = {
      ...kit.settings.settings,
      minPayoutHalalas: 56321,
    };
    await kit.schedule.execute();
    expect(kit.payouts.rows).toEqual([]);

    // Equal to balance -> scheduled.
    kit.settings.settings = {
      ...kit.settings.settings,
      minPayoutHalalas: 56320,
    };
    await kit.schedule.execute();
    expect(kit.payouts.rows).toHaveLength(1);
    expect(kit.payouts.rows[0]?.amount.halalas).toBe(56320);
  });

  it('makes nothing on another day', async () => {
    const kit = await withSale();

    await kit.schedule.execute();

    expect(kit.payouts.rows).toEqual([]);
  });

  it('pays next week only what is not yet in an unpaid payout', async () => {
    const kit = await withSale();
    kit.clock.set(SUNDAY);
    await kit.schedule.execute();
    kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
    await kit.accrue.execute('b');
    kit.clock.set(new Date('2026-12-27T09:00:00.000Z'));

    await kit.schedule.execute();

    expect(kit.payouts.rows.map((row) => row.amount.halalas)).toEqual([
      56320, 56320,
    ]);
  });

  it('starts a period the day after the previous payout’s, however long ago (QA R-M-4)', async () => {
    const kit = await withSale('2026-12-02T09:00:00.000Z');
    kit.clock.set(new Date('2026-12-06T09:00:00.000Z'));
    await kit.schedule.execute();
    kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
    await kit.accrue.execute('b');
    // No sale the week of 2026-12-13: the next payout covers both weeks.
    kit.clock.set(SUNDAY);

    await kit.schedule.execute();

    expect(
      kit.payouts.rows.map((row) => [row.periodStart, row.periodEnd]),
    ).toEqual([
      ['2026-12-02', '2026-12-05'],
      ['2026-12-06', '2026-12-19'],
    ]);
  });

  it('holds a suspended store’s payouts and releases them once reinstated', async () => {
    const kit = await withSale();
    kit.vendors.vendors.set(HELD, financeVendor({ id: HELD, suspended: true }));
    kit.orders.sales.set('h', orderSale({ orderId: 'h', vendorId: HELD }));
    await kit.accrue.execute('h');
    kit.clock.set(SUNDAY);

    await kit.schedule.execute();
    expect(kit.payouts.rows.map((row) => [row.vendorId, row.status])).toEqual([
      [FINANCE_VENDOR_ID, 'scheduled'],
      [HELD, 'on_hold'],
    ]);

    kit.vendors.vendors.set(HELD, financeVendor({ id: HELD }));
    await kit.schedule.execute();
    expect(kit.payouts.rows.map((row) => row.status)).toEqual([
      'scheduled',
      'scheduled',
    ]);
  });

  it('follows the payout day setting', async () => {
    // Friday: the Saturday payout settles the week up to Friday.
    const kit = await withSale('2026-12-18T09:00:00.000Z');
    kit.settings.settings = { ...kit.settings.settings, payoutDay: 'saturday' };

    await kit.schedule.execute();

    expect(kit.payouts.rows).toHaveLength(1);
  });

  it('pays only the entries up to the end of the week; later ones wait for next week (QA M-7)', async () => {
    const kit = await withSale();
    // Sunday 01:00 Riyadh, after the week the payout settles.
    kit.ledger.now = new Date('2026-12-19T22:00:00.000Z');
    kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
    await kit.accrue.execute('b');
    kit.clock.set(SUNDAY);

    await kit.schedule.execute();
    kit.clock.set(new Date('2026-12-27T09:00:00.000Z'));
    await kit.schedule.execute();

    expect(
      kit.payouts.rows.map((row) => [row.periodEnd, row.amount.halalas]),
    ).toEqual([
      ['2026-12-19', 56320],
      ['2026-12-26', 56320],
    ]);
  });
});
