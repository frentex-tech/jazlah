import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

describe('GetVendorEarningsUseCase', () => {
  it('answers the totals, the balance and the next payout day', async () => {
    const { earnings, accrue, orders, ledger } = buildFinanceUseCases();
    ledger.now = new Date('2026-12-19T09:00:00.000Z');
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');

    const result = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-13',
      '2026-12-19',
    );

    expect(result.balance.halalas).toBe(56320);
    expect(result.commissionBasisPoints).toBe(1200);
    expect(result.current.sales.halalas).toBe(64000);
    expect(result.current.commission.halalas).toBe(7680);
    expect(result.current.orders).toBe(1);
    expect(result.previous.orders).toBe(0);
    // The clock is Saturday 2026-12-19; payouts are on Sunday.
    expect(result.nextPayout?.date).toBe('2026-12-20');
    expect(result.nextPayout?.amount.halalas).toBe(56320);
    expect(result.payoutAccount).toEqual({
      accountName: 'Butcher LLC',
      ibanLast4: '1234',
    });
    expect(result.payoutDay).toBe('sunday');
  });

  it('on the payout day before its run, answers what the run will pay: not what arrived since midnight (QA R-M-5)', async () => {
    const { earnings, accrue, orders, settings, ledger } =
      buildFinanceUseCases();
    settings.settings = { ...settings.settings, payoutDay: 'saturday' };
    ledger.now = new Date('2026-12-18T09:00:00.000Z');
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');
    ledger.now = new Date('2026-12-19T08:00:00.000Z');
    orders.sales.set('b', orderSale({ orderId: 'b' }));
    await accrue.execute('b');

    const result = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-19',
      '2026-12-19',
    );

    expect(result.nextPayout).toEqual({
      date: '2026-12-19',
      amount: expect.objectContaining({ halalas: 56320 }) as unknown,
    });
  });

  it('on the payout day, moves to next week what all arrived since midnight (QA R-M-5)', async () => {
    const { earnings, accrue, orders, settings } = buildFinanceUseCases();
    settings.settings = { ...settings.settings, payoutDay: 'saturday' };
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');

    const result = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-19',
      '2026-12-19',
    );

    expect(result.nextPayout).toEqual({
      date: '2026-12-26',
      amount: expect.objectContaining({ halalas: 56320 }) as unknown,
    });
  });

  it('has no next payout with nothing due, or for a suspended store, and no account without bank details', async () => {
    const { earnings, vendors, accrue, orders } = buildFinanceUseCases();
    vendors.vendors.set(
      FINANCE_VENDOR_ID,
      financeVendor({ ibanLast4: null, accountHolderName: null }),
    );
    const empty = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-19',
      '2026-12-19',
    );
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');
    vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor({ suspended: true }));
    const held = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-19',
      '2026-12-19',
    );

    expect(empty.nextPayout).toBeNull();
    expect(empty.payoutAccount).toBeNull();
    expect(held.nextPayout).toBeNull();
  });

  it('refuses an unknown store with NOT_FOUND', async () => {
    const { earnings } = buildFinanceUseCases();

    const error = await earnings
      .execute('unknown', '2026-12-19', '2026-12-19')
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.NOT_FOUND);
  });

  it('answers the scheduled payout once made, and only what is not in it after', async () => {
    const { earnings, accrue, orders, clock, schedule } =
      buildFinanceUseCases();
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');
    clock.set(new Date('2026-12-20T09:00:00.000Z'));
    await schedule.execute();

    const result = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-20',
      '2026-12-20',
    );

    expect(result.nextPayout?.date).toBe('2026-12-20');
    expect(result.nextPayout?.amount.halalas).toBe(56320);
  });

  it('moves what is due to next week once today’s payout is made (QA M-16)', async () => {
    const kit = buildFinanceUseCases();
    kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
    await kit.accrue.execute('a');
    kit.clock.set(new Date('2026-12-20T09:00:00.000Z'));
    await kit.schedule.execute();
    await kit.markPaid.execute('payout-1', {
      transferRef: 'TRX-1',
      paidAt: new Date('2026-12-20T08:00:00.000Z'),
      paidById: '66666666-6666-4666-8666-666666666666',
    });
    kit.ledger.now = new Date('2026-12-20T10:00:00.000Z');
    kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
    await kit.accrue.execute('b');

    const result = await kit.earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-20',
      '2026-12-20',
    );

    expect(result.nextPayout).toEqual({
      date: '2026-12-27',
      amount: expect.objectContaining({ halalas: 56320 }) as unknown,
    });
  });
});
