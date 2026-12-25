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

  it('refuses an Eid al-Adha order after its cancelUntil, and quotes it up to it', async () => {
    // The kit's clock is 2026-12-20T09:00:00Z.
    const kit = setUp({ adhaSlotId: 'slot-1', orderType: 'adha' });
    const terms = {
      slotId: 'slot-1',
      slotStart: '07:00',
      slotEnd: '11:00',
      cancelHoursBefore: 48,
      cancelUntil: new Date('2026-12-20T09:00:00.000Z'),
    };
    kit.adhaTerms.set('slot-1', terms);
    await expect(kit.quote.execute('user-1', 'order-1')).resolves.toMatchObject(
      {
        refund: Money.of(100_000),
      },
    );
    kit.adhaTerms.set('slot-1', {
      ...terms,
      cancelUntil: new Date('2026-12-20T08:59:59.999Z'),
    });
    await expect(kit.quote.execute('user-1', 'order-1')).rejects.toMatchObject({
      code: 'ADHA_CANCEL_WINDOW_CLOSED',
      details: { cancelUntil: '2026-12-20T08:59:59.999Z' },
    });
  });
});
