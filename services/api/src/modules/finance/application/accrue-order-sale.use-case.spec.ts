import { Money } from '@common/money/money';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

describe('AccrueOrderSaleUseCase', () => {
  it('records a delivered order’s sales without VAT and takes the commission', async () => {
    const { accrue, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());

    await accrue.execute(orderSale().orderId);

    expect(ledger.entries).toHaveLength(1);
    expect(ledger.entries[0]).toMatchObject({
      kind: 'sale',
      orderNumber: 'JZ-1001',
      referenceType: 'order-sale',
      referenceId: orderSale().orderId,
    });
    expect(ledger.entries[0]?.sales.halalas).toBe(64000);
    expect(ledger.entries[0]?.commission.halalas).toBe(-7680);
    expect(ledger.entries[0]?.net.halalas).toBe(56320);
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(56320);
  });

  it('records a collected order too, once however often it runs', async () => {
    const { accrue, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale({ status: 'collected' }));

    await accrue.execute(orderSale().orderId);
    await accrue.execute(orderSale().orderId);

    expect(ledger.entries).toHaveLength(1);
  });

  it.each(['confirmed', 'cancelled', 'returned'])(
    'records nothing for an order %s',
    async (status) => {
      const { accrue, orders, ledger } = buildFinanceUseCases();
      orders.sales.set(orderSale().orderId, orderSale({ status }));

      await accrue.execute(orderSale().orderId);

      expect(ledger.entries).toHaveLength(0);
    },
  );

  it('records nothing for an unknown order, the platform’s store or a zero sale', async () => {
    const { accrue, orders, vendors, ledger } = buildFinanceUseCases();
    await accrue.execute('unknown');
    vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor({ isPlatform: true }));
    orders.sales.set('platform', orderSale({ orderId: 'platform' }));
    await accrue.execute('platform');
    vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor());
    orders.sales.set(
      'free',
      orderSale({ orderId: 'free', itemsGross: Money.zero() }),
    );
    await accrue.execute('free');

    expect(ledger.entries).toHaveLength(0);
  });
});
