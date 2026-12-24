import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import type { Order } from '@modules/orders';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

/** Replays the first result of a key, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, unknown>();
  return {
    runOnce: async <T>(op: string, key: string, work: () => Promise<T>) => {
      const id = `${op}:${key}`;
      if (outcomes.has(id)) return outcomes.get(id) as T;
      const result = await work();
      outcomes.set(id, result);
      return result;
    },
  };
}

function setUp(order: Partial<Order> = {}, paid = true) {
  const kit = refundsTestKit(new FakePaymentProvider(), replaying());
  kit.orders.set(
    'order-1',
    testOrder({ wallet: Money.of(20_000), total: Money.of(120_000), ...order }),
  );
  if (paid) kit.payments.set('payment-1', testPayment());
  return kit;
}

const customer = {
  orderId: 'order-1',
  actor: { type: 'customer', id: 'user-1' },
  note: 'changed_mind',
  amount: null,
  idempotencyKey: 'key-1',
} as const;
const admin = {
  orderId: 'order-1',
  actor: { type: 'admin', id: 'admin-1' },
  note: 'العميل طلب الإلغاء',
  amount: null,
  idempotencyKey: null,
} as const;

describe('CancelOrderUseCase', () => {
  it('refunds the card part to the card and the wallet part to the wallet, then cancels', async () => {
    const kit = setUp();
    const { order, refunds } = await kit.cancel.execute({
      ...customer,
      refundTo: 'card',
    });
    expect(order.status).toBe('cancelled');
    expect(
      refunds.map((r) => [r.destination, r.amount.halalas, r.status]),
    ).toEqual([
      ['original', 100_000, 'pending'],
      ['wallet', 20_000, 'succeeded'],
    ]);
    expect(kit.transitions).toEqual([
      { orderId: 'order-1', actor: customer.actor, note: 'changed_mind' },
    ]);
  });

  it('refunds everything to the wallet when asked', async () => {
    const kit = setUp();
    const { refunds } = await kit.cancel.execute({
      ...customer,
      refundTo: 'wallet',
    });
    expect(refunds.map((r) => [r.destination, r.amount.halalas])).toEqual([
      ['wallet', 120_000],
    ]);
    expect(kit.movements.map((m) => m.amount)).toEqual([Money.of(120_000)]);
  });

  it('refunds a cash order’s wallet part to the wallet even when the card is asked', async () => {
    const kit = setUp({ paymentMethod: 'cod', status: 'new' }, false);
    const { refunds } = await kit.cancel.execute({
      ...customer,
      refundTo: 'card',
    });
    expect(refunds.map((r) => [r.destination, r.amount.halalas])).toEqual([
      ['wallet', 20_000],
    ]);
  });

  it('cancels with no refund when nothing was paid', async () => {
    const kit = setUp(
      { wallet: Money.zero(), status: 'pending_payment' },
      false,
    );
    const { order, refunds } = await kit.cancel.execute({
      ...customer,
      refundTo: 'card',
    });
    expect(order.status).toBe('cancelled');
    expect(refunds).toEqual([]);
  });

  it('refuses a customer once preparing started, and another customer’s order', async () => {
    const preparing = setUp({ status: 'preparing' });
    await expect(
      preparing.cancel.execute({ ...customer, refundTo: 'wallet' }),
    ).rejects.toMatchObject({ code: 'CANCEL_NOT_ALLOWED' });
    const other = setUp({ userId: 'user-2' });
    await expect(
      other.cancel.execute({ ...customer, refundTo: 'wallet' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect([...preparing.refunds.rows, ...other.refunds.rows]).toEqual([]);
  });

  describe('an Eid al-Adha order (cancelUntil)', () => {
    // The kit's clock is 2026-12-20T09:00:00Z.
    function adha(cancelUntil: string) {
      const kit = setUp({ adhaSlotId: 'slot-1', orderType: 'adha' });
      kit.adhaTerms.set('slot-1', {
        slotId: 'slot-1',
        slotStart: '07:00',
        slotEnd: '11:00',
        cancelHoursBefore: 48,
        cancelUntil: new Date(cancelUntil),
      });
      return kit;
    }

    it('lets the customer cancel up to the deadline itself', async () => {
      const kit = adha('2026-12-20T09:00:00.000Z');
      const { order } = await kit.cancel.execute({
        ...customer,
        refundTo: 'card',
      });
      expect(order.status).toBe('cancelled');
    });

    it('refuses the customer after it, refunding nothing', async () => {
      const kit = adha('2026-12-20T08:59:59.999Z');
      await expect(
        kit.cancel.execute({ ...customer, refundTo: 'card' }),
      ).rejects.toMatchObject({
        code: 'ADHA_CANCEL_WINDOW_CLOSED',
        details: { cancelUntil: '2026-12-20T08:59:59.999Z' },
      });
      expect(kit.refunds.rows).toEqual([]);
      expect(kit.transitions).toEqual([]);
    });

    it('leaves an admin unbound by it', async () => {
      const kit = adha('2026-12-19T09:00:00.000Z');
      const { order } = await kit.cancel.execute({
        ...admin,
        refundTo: 'card',
      });
      expect(order.status).toBe('cancelled');
    });

    it('checks the status first', async () => {
      const kit = setUp({ adhaSlotId: 'slot-1', status: 'preparing' });
      kit.adhaTerms.set('slot-1', {
        slotId: 'slot-1',
        slotStart: '07:00',
        slotEnd: '11:00',
        cancelHoursBefore: 48,
        cancelUntil: new Date('2026-12-19T09:00:00.000Z'),
      });
      await expect(
        kit.cancel.execute({ ...customer, refundTo: 'card' }),
      ).rejects.toMatchObject({ code: 'CANCEL_NOT_ALLOWED' });
    });
  });

  it('lets an admin cancel while preparing with a partial refund, audited', async () => {
    const kit = setUp({ status: 'preparing' });
    const { refunds } = await kit.cancel.execute({
      ...admin,
      refundTo: 'card',
      amount: Money.of(30_000),
    });
    expect(
      refunds.map((r) => [r.destination, r.amount.halalas, r.actorId]),
    ).toEqual([['original', 30_000, 'admin-1']]);
    expect(kit.audit.rows).toHaveLength(1);
  });

  it('refuses an admin above what was paid, and a delivered order', async () => {
    const kit = setUp();
    await expect(
      kit.cancel.execute({
        ...admin,
        refundTo: 'wallet',
        amount: Money.of(120_001),
      }),
    ).rejects.toMatchObject({
      code: 'REFUND_EXCEEDS_PAID',
      details: { refundableHalalas: 120_000 },
    });
    const delivered = setUp({ status: 'delivered' });
    await expect(
      delivered.cancel.execute({ ...admin, refundTo: 'wallet' }),
    ).rejects.toMatchObject({
      code: 'ORDER_TRANSITION_NOT_ALLOWED',
      details: { from: 'delivered', to: 'cancelled' },
    });
  });

  it('answers a retry with the same key once, and refuses the key with another body', async () => {
    const kit = setUp();
    await kit.cancel.execute({ ...customer, refundTo: 'wallet' });
    const again = await kit.cancel.execute({ ...customer, refundTo: 'wallet' });
    expect(again.order.status).toBe('cancelled');
    expect(kit.refunds.rows).toHaveLength(1);
    expect(kit.transitions).toHaveLength(1);
    await expect(
      kit.cancel.execute({ ...customer, refundTo: 'card' }),
    ).rejects.toMatchObject({ code: 'IDEMPOTENCY_KEY_REUSED' });
  });
});
