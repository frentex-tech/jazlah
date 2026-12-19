import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { Order } from '@modules/orders';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

function setUp(order: Partial<Order> = {}, paid = true) {
  const kit = refundsTestKit(new FakePaymentProvider());
  kit.orders.set('order-1', testOrder(order));
  if (paid) kit.payments.set('payment-1', testPayment());
  return kit;
}

describe('QuoteOrderCancellationUseCase', () => {
  it('quotes everything paid back, free, with the card allowed', async () => {
    expect(await setUp().quote.execute('user-1', 'order-1')).toEqual({
      items: Money.of(97_000),
      deliveryFee: Money.of(3_000),
      fee: Money.zero(),
      refund: Money.of(100_000),
      originalAllowed: true,
    });
  });

  it('quotes nothing back and no card for an unpaid cash order', async () => {
    const quote = await setUp(
      { paymentMethod: 'cod', status: 'new' },
      false,
    ).quote.execute('user-1', 'order-1');
    expect(quote).toMatchObject({
      refund: Money.zero(),
      originalAllowed: false,
    });
  });

  it('refuses once preparing started, and another customer’s order', async () => {
    await expect(
      setUp({ status: 'preparing' }).quote.execute('user-1', 'order-1'),
    ).rejects.toMatchObject({ code: 'CANCEL_NOT_ALLOWED' });
    await expect(
      setUp().quote.execute('user-2', 'order-1'),
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
