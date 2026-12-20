import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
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

/** A card payment of 1000 SAR beside 200 SAR from the wallet: 1200 SAR refundable. */
function setUp() {
  const kit = refundsTestKit(new FakePaymentProvider(), replaying());
  kit.orders.set(
    'order-1',
    testOrder({ wallet: Money.of(20_000), total: Money.of(120_000) }),
  );
  kit.payments.set('payment-1', testPayment());
  return kit;
}

const request = {
  orderId: 'order-1',
  reason: 'C-1001',
  actorId: 'admin-1',
  idempotencyKey: 'complaint:c-1',
} as const;

describe('RefundOrderByChoiceUseCase', () => {
  it('sends to the card what it takes and the rest to the wallet', async () => {
    const kit = setUp();

    const results = await kit.refundByChoice.execute({
      ...request,
      amount: Money.of(110_000),
      choice: 'card',
    });

    expect(results.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['original', 100_000],
      ['wallet', 10_000],
    ]);
    expect(kit.movements.map((m) => m.amount.halalas)).toEqual([10_000]);
  });

  it('refunds everything refundable to the wallet when the amount is null', async () => {
    const kit = setUp();

    const results = await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'wallet',
    });

    expect(results.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['wallet', 120_000],
    ]);
  });

  it('refuses more than is refundable, refunding nothing', async () => {
    const kit = setUp();

    await expect(
      kit.refundByChoice.execute({
        ...request,
        amount: Money.of(120_001),
        choice: 'wallet',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 120_000 },
    });
    expect(kit.movements).toEqual([]);
  });

  it('makes each part once when repeated with the same key', async () => {
    const kit = setUp();
    const once = {
      ...request,
      amount: Money.of(5_000),
      choice: 'wallet',
    } as const;

    await kit.refundByChoice.execute(once);
    await kit.refundByChoice.execute(once);

    expect(kit.movements).toHaveLength(1);
  });

  it('refunds a delivered COD order’s collected cash to the wallet, even when the card is asked, at most what was paid', async () => {
    const kit = refundsTestKit(new FakePaymentProvider(), replaying());
    kit.orders.set(
      'order-1',
      testOrder({
        status: 'delivered',
        paymentMethod: 'cod',
        wallet: Money.of(1_500),
        total: Money.of(7_634),
      }),
    );
    kit.collected.set('order-1', 6_134);

    await expect(
      kit.refundByChoice.execute({
        ...request,
        amount: Money.of(7_635),
        choice: 'card',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 7_634 },
    });
    const made = await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'card',
    });

    expect(made.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['wallet', 7_634],
    ]);
  });

  it('counts a collected pickup COD order’s total less the wallet part as paid, to the wallet', async () => {
    const kit = refundsTestKit(new FakePaymentProvider(), replaying());
    kit.orders.set(
      'order-1',
      testOrder({
        status: 'collected',
        fulfilment: 'pickup',
        paymentMethod: 'cod',
        wallet: Money.of(1_500),
        total: Money.of(7_634),
      }),
    );

    const made = await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'card',
    });

    // 6,134 in cash at the counter and 1,500 from the wallet.
    expect(made.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['wallet', 7_634],
    ]);
  });

  it('counts no cash for a pickup COD order not yet collected', async () => {
    const kit = refundsTestKit(new FakePaymentProvider(), replaying());
    kit.orders.set(
      'order-1',
      testOrder({
        status: 'ready',
        fulfilment: 'pickup',
        paymentMethod: 'cod',
        wallet: Money.of(1_500),
        total: Money.of(7_634),
      }),
    );
    await expect(
      kit.refundByChoice.execute({
        ...request,
        amount: Money.of(1_501),
        choice: 'wallet',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 1_500 },
    });
  });
});
