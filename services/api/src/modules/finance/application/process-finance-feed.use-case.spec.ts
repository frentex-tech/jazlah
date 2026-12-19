import { Money } from '@common/money/money';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  orderSale,
} from './finance-use-cases.fake';

describe('ProcessFinanceFeedUseCase', () => {
  it('records sales, then refunds, marking each recorded', async () => {
    const { process, feed, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());
    feed.refunds = [
      {
        id: 'r',
        refundId: 'refund-1',
        orderId: orderSale().orderId,
        amount: Money.of(11500),
        reason: null,
      },
    ];
    feed.sales = [{ id: 's', orderId: orderSale().orderId }];

    await process.execute();

    expect(ledger.entries.map((entry) => entry.kind)).toEqual([
      'sale',
      'refund',
    ]);
    expect(feed.completed).toEqual(['s', 'r']);
  });

  it('applies each entry once when run twice', async () => {
    const { process, feed, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());
    feed.sales = [{ id: 's', orderId: orderSale().orderId }];

    await process.execute();
    feed.completed = [];
    await process.execute();

    expect(ledger.entries).toHaveLength(1);
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(56320);
  });

  it('leaves a refund pending while its order is on its way', async () => {
    const { process, feed, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale({ status: 'preparing' }));
    feed.refunds = [
      {
        id: 'r',
        refundId: 'refund-1',
        orderId: orderSale().orderId,
        amount: Money.of(11500),
        reason: null,
      },
    ];

    await process.execute();

    expect(feed.completed).toEqual([]);
    expect(ledger.entries).toHaveLength(0);
  });
});
