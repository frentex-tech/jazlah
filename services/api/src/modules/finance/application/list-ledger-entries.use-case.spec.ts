import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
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

describe('ListLedgerEntriesUseCase', () => {
  it('pages the store’s entries newest first', async () => {
    const { list } = await twoDays();

    const page = await list.execute(
      { vendorId: FINANCE_VENDOR_ID, from: null, to: null },
      { cursor: null, limit: 1 },
    );

    expect(page.items.map((entry) => entry.orderId)).toEqual(['b']);
    expect(page.nextCursor).not.toBeNull();
  });

  it('keeps Riyadh days', async () => {
    const { list } = await twoDays();

    const page = await list.execute(
      { vendorId: FINANCE_VENDOR_ID, from: '2026-12-18', to: '2026-12-18' },
      { cursor: null, limit: 20 },
    );

    expect(page.items.map((entry) => entry.orderId)).toEqual(['b']);
  });

  it('refuses an unknown store with NOT_FOUND', async () => {
    const { list } = buildFinanceUseCases();

    const error = await list
      .execute(
        { vendorId: 'unknown', from: null, to: null },
        { cursor: null, limit: 20 },
      )
      .catch((e: unknown) => e);

    expect((error as AppError).code).toBe(ErrorCode.NOT_FOUND);
  });
});
