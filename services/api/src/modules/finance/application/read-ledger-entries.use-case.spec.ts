import { AppError } from '@common/errors/app-error';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  orderSale,
} from './finance-use-cases.fake';

async function twoDays() {
  const kit = buildFinanceUseCases();
  kit.ledger.now = new Date('2026-12-17T20:59:00.000Z'); // 23:59 on the 17th, Riyadh
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  await kit.accrue.execute('a');
  kit.ledger.now = new Date('2026-12-17T21:00:00.000Z'); // 00:00 on the 18th, Riyadh
  kit.orders.sales.set('b', orderSale({ orderId: 'b' }));
  await kit.accrue.execute('b');
  return kit;
}

describe('ReadLedgerEntriesUseCase', () => {
  it('reads every entry in the days, oldest first', async () => {
    const { read } = await twoDays();

    const entries = await read.execute({
      vendorId: FINANCE_VENDOR_ID,
      from: '2026-12-17',
      to: '2026-12-18',
    });

    expect(entries.map((entry) => entry.orderId)).toEqual(['a', 'b']);
  });

  it('settles what the paid payout’s period covers, not a sale on its day before it was made (QA R-M-3)', async () => {
    const kit = await twoDays();
    kit.clock.set(new Date('2026-12-20T09:00:00.000Z'));
    kit.ledger.now = new Date('2026-12-20T06:00:00.000Z'); // 09:00 on the payout day
    kit.orders.sales.set('c', orderSale({ orderId: 'c' }));
    await kit.accrue.execute('c');
    await kit.schedule.execute();
    await kit.markPaid.execute('payout-1', {
      transferRef: 'TRX-1',
      paidAt: new Date('2026-12-20T08:00:00.000Z'),
      paidById: '66666666-6666-4666-8666-666666666666',
    });

    const entries = await kit.read.execute({
      vendorId: FINANCE_VENDOR_ID,
      from: '2026-12-17',
      to: '2026-12-20',
    });

    expect(
      entries.map((entry) => [entry.orderId ?? entry.kind, entry.settled]),
    ).toEqual([
      ['a', true],
      ['b', true],
      ['c', false],
      ['payout', true],
    ]);
  });

  it('refuses an unknown store with NOT_FOUND', async () => {
    const { read } = buildFinanceUseCases();

    await expect(
      read.execute({ vendorId: 'unknown', from: null, to: null }),
    ).rejects.toBeInstanceOf(AppError);
  });
});
