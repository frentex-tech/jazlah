import { Money } from '@common/money/money';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const HELD = '44444444-4444-4444-8444-444444444444';
const EMPTY = '55555555-5555-4555-8555-555555555555';
const PAGE = { cursor: null, limit: 20 };

async function threeStores() {
  const kit = buildFinanceUseCases();
  kit.vendors.vendors.set(HELD, financeVendor({ id: HELD, suspended: true }));
  kit.vendors.vendors.set(EMPTY, financeVendor({ id: EMPTY }));
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  kit.orders.sales.set('b', orderSale({ orderId: 'b', vendorId: HELD }));
  await kit.accrue.execute('a');
  await kit.accrue.execute('b');
  await kit.record.execute({
    vendorId: EMPTY,
    kind: 'adjustment',
    referenceType: 'adjustment',
    referenceId: 'x',
    orderId: null,
    orderNumber: null,
    reference: null,
    sales: Money.zero(),
    commission: Money.zero(),
    net: Money.of(-100),
    commissionBasisPoints: null,
    createdById: null,
  });
  return kit;
}

describe('ListVendorBalancesUseCase', () => {
  it('lists every account, newest first, with names, totals and status', async () => {
    const { balances } = await threeStores();

    const page = await balances.execute(null, PAGE);

    expect(page.items.map((item) => [item.vendorId, item.status])).toEqual([
      [EMPTY, 'nothing_due'],
      [HELD, 'on_hold'],
      [FINANCE_VENDOR_ID, 'ready'],
    ]);
    expect(page.items[2]?.vendorName.en).toBe('Butcher');
    expect(page.items[2]?.sales.halalas).toBe(64000);
    expect(page.items[2]?.commission.halalas).toBe(7680);
    expect(page.items[2]?.balance.halalas).toBe(56320);
  });

  it.each([
    ['ready', FINANCE_VENDOR_ID],
    ['on_hold', HELD],
    ['nothing_due', EMPTY],
  ] as const)('keeps only %s', async (status, vendorId) => {
    const { balances } = await threeStores();

    const page = await balances.execute(status, PAGE);

    expect(page.items.map((item) => item.vendorId)).toEqual([vendorId]);
  });
});
