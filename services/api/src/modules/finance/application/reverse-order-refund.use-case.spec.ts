import { Money } from '@common/money/money';
import type { OrderRefundEvent } from '../domain/order-refund-event.type';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  orderSale,
} from './finance-use-cases.fake';

function refund(halalas: number, refundId = 'refund-1'): OrderRefundEvent {
  return {
    id: `outbox-${refundId}`,
    refundId,
    orderId: orderSale().orderId,
    amount: Money.of(halalas),
    reason: 'Missing item',
  };
}

describe('ReverseOrderRefundUseCase', () => {
  it('takes back the refund’s sales and gives back its commission', async () => {
    const { accrue, reverse, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());
    await accrue.execute(orderSale().orderId);

    expect(await reverse.execute(refund(11500))).toBe(true);

    const entry = ledger.entries[1];
    expect(entry).toMatchObject({
      kind: 'refund',
      reference: 'Missing item',
      referenceType: 'order-refund',
      referenceId: 'refund-1',
    });
    expect(entry?.sales.halalas).toBe(-10000);
    expect(entry?.commission.halalas).toBe(1200);
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(
      56320 - 8800,
    );
  });

  it('records a refund once', async () => {
    const { reverse, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());

    await reverse.execute(refund(11500));
    await reverse.execute(refund(11500));

    expect(ledger.entries.map((entry) => entry.kind)).toEqual([
      'sale',
      'refund',
    ]);
  });

  it('records the sale first when it is not yet (an order delivered before finance)', async () => {
    const { reverse, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());

    await reverse.execute(refund(73600));

    expect((await ledger.orderAmounts(orderSale().orderId)).sales.halalas).toBe(
      0,
    );
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(0);
  });

  it('takes nothing more once the sale is refunded (the delivery fee)', async () => {
    const { reverse, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(orderSale().orderId, orderSale());
    await reverse.execute(refund(73600));

    expect(await reverse.execute(refund(2500, 'refund-2'))).toBe(true);

    expect(ledger.entries).toHaveLength(2);
  });

  it.each(['cancelled', 'returned'])(
    'is done with a refund of an order %s, recording nothing',
    async (status) => {
      const { reverse, orders, ledger } = buildFinanceUseCases();
      orders.sales.set(orderSale().orderId, orderSale({ status }));

      expect(await reverse.execute(refund(11500))).toBe(true);
      expect(ledger.entries).toHaveLength(0);
    },
  );

  it('is done with a refund of an unknown order', async () => {
    const { reverse } = buildFinanceUseCases();

    expect(await reverse.execute(refund(11500))).toBe(true);
  });

  it('waits while the order is on its way', async () => {
    const { reverse, orders, ledger } = buildFinanceUseCases();
    orders.sales.set(
      orderSale().orderId,
      orderSale({ status: 'out_for_delivery' }),
    );

    expect(await reverse.execute(refund(11500))).toBe(false);
    expect(ledger.entries).toHaveLength(0);
  });
});
