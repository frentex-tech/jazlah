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

  it('counts today when it is the payout day', async () => {
    const { earnings, accrue, orders, settings } = buildFinanceUseCases();
    settings.settings = { ...settings.settings, payoutDay: 'saturday' };
    orders.sales.set('a', orderSale({ orderId: 'a' }));
    await accrue.execute('a');

    const result = await earnings.execute(
      FINANCE_VENDOR_ID,
      '2026-12-19',
      '2026-12-19',
    );

    expect(result.nextPayout?.date).toBe('2026-12-19');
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
});
