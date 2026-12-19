import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const OTHER = '44444444-4444-4444-8444-444444444444';
const ALL = { status: null, vendorId: null, from: null, to: null };

async function twoStores() {
  const kit = buildFinanceUseCases();
  kit.vendors.vendors.set(OTHER, financeVendor({ id: OTHER, ibanLast4: null }));
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  kit.orders.sales.set('b', orderSale({ orderId: 'b', vendorId: OTHER }));
  await kit.accrue.execute('a');
  await kit.accrue.execute('b');
  kit.clock.set(new Date('2026-12-20T09:00:00.000Z'));
  await kit.schedule.execute();
  return kit;
}

describe('ListPayoutsUseCase', () => {
  it('pages payouts newest first, with the store’s name and IBAN', async () => {
    const { listPayouts } = await twoStores();

    const page = await listPayouts.execute(ALL, { cursor: null, limit: 1 });

    expect(page.items).toEqual([
      expect.objectContaining({
        vendorId: OTHER,
        ibanLast4: null,
        paidBy: null,
      }),
    ]);
    expect(page.nextCursor).not.toBeNull();
  });

  it('keeps one store or one status', async () => {
    const { listPayouts } = await twoStores();

    const mine = await listPayouts.execute(
      { ...ALL, vendorId: FINANCE_VENDOR_ID },
      { cursor: null, limit: 20 },
    );
    const paid = await listPayouts.execute(
      { ...ALL, status: 'paid' },
      { cursor: null, limit: 20 },
    );

    expect(mine.items.map((item) => item.vendorId)).toEqual([
      FINANCE_VENDOR_ID,
    ]);
    expect(paid.items).toEqual([]);
  });
});

describe('ReadPayoutsUseCase', () => {
  it('reads every payout whose period ends in the days, unpaged', async () => {
    const { readPayouts } = await twoStores();

    expect(
      await readPayouts.execute({
        ...ALL,
        from: '2026-12-19',
        to: '2026-12-19',
      }),
    ).toHaveLength(2);
    expect(
      await readPayouts.execute({ ...ALL, from: '2026-12-20', to: null }),
    ).toEqual([]);
  });
});
