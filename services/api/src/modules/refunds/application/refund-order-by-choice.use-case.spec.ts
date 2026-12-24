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

describe('RefundOrderByChoiceUseCase, across several payments (contract §6.4)', () => {
  /** Records each `order-refund` key, replaying as `IdempotencyRunner` does. */
  function keyed() {
    const keys: string[] = [];
    const inner = replaying();
    return {
      keys,
      runner: {
        runOnce: <T>(op: string, key: string, work: () => Promise<T>) => {
          if (op === 'order-refund') keys.push(key);
          return inner.runOnce(op, key, work);
        },
      },
    };
  }

  /** An occasion order paid in two parts: the older deposit, the newer balance. */
  function occasion(total: number, deposit: number, balance: number) {
    const { keys, runner } = keyed();
    const kit = refundsTestKit(new FakePaymentProvider(), runner);
    kit.orders.set(
      'order-1',
      testOrder({
        status: 'out_for_delivery',
        orderType: 'occasion',
        total: Money.of(total),
      }),
    );
    kit.payments.set(
      'deposit',
      testPayment({
        id: 'deposit',
        amount: Money.of(deposit),
        occasionPart: 'deposit',
        createdAt: new Date('2026-12-20T08:00:00Z'),
      }),
    );
    kit.payments.set(
      'balance',
      testPayment({
        id: 'balance',
        amount: Money.of(balance),
        occasionPart: 'balance',
        createdAt: new Date('2026-12-21T08:00:00Z'),
      }),
    );
    return { kit, keys };
  }

  it('keeps one card refund keyed <key>:card on the one payment of an ordinary order', async () => {
    const { keys, runner } = keyed();
    const kit = refundsTestKit(new FakePaymentProvider(), runner);
    kit.orders.set('order-1', testOrder());
    kit.payments.set('payment-1', testPayment());

    await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'card',
    });

    expect(keys).toEqual(['complaint:c-1:card']);
    expect(
      kit.refunds.rows.map((r) => [
        r.paymentId,
        r.destination,
        r.amount.halalas,
      ]),
    ).toEqual([['payment-1', 'original', 100_000]]);
  });

  it('Ex A: refunds both payments to the card, the balance first (211,750 then 90,750)', async () => {
    const { kit, keys } = occasion(302_500, 90_750, 211_750);

    const made = await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'card',
    });

    expect(made.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['original', 211_750],
      ['original', 90_750],
    ]);
    expect(
      kit.refunds.rows.map((r) => [r.paymentId, r.status, r.amount.halalas]),
    ).toEqual([
      ['balance', 'pending', 211_750],
      ['deposit', 'pending', 90_750],
    ]);
    expect(keys).toEqual(['complaint:c-1:card', 'complaint:c-1:card:deposit']);
    expect(
      await kit.readRefundable.execute(kit.orders.get('order-1')!),
    ).toEqual({ total: Money.zero(), card: Money.zero(), cardPaymentId: null });
  });

  it('Ex A: refunds all 302,500 to the wallet in one movement', async () => {
    const { kit } = occasion(302_500, 90_750, 211_750);

    const made = await kit.refundByChoice.execute({
      ...request,
      amount: null,
      choice: 'wallet',
    });

    expect(made.map((r) => [r.destination, r.amountHalalas])).toEqual([
      ['wallet', 302_500],
    ]);
    expect(kit.movements.map((m) => m.amount.halalas)).toEqual([302_500]);
  });

  it('Ex B: puts 500,000 on the balance alone, leaves 498,567, and refuses 998,568', async () => {
    const { kit } = occasion(998_567, 299_570, 698_997);
    await expect(
      kit.refundByChoice.execute({
        ...request,
        amount: Money.of(998_568),
        choice: 'card',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 998_567 },
    });

    await kit.refundByChoice.execute({
      ...request,
      amount: Money.of(500_000),
      choice: 'card',
    });

    expect(
      kit.refunds.rows.map((r) => [r.paymentId, r.amount.halalas]),
    ).toEqual([['balance', 500_000]]);
    expect(
      await kit.readRefundable.execute(kit.orders.get('order-1')!),
    ).toEqual({
      total: Money.of(498_567),
      card: Money.of(498_567),
      cardPaymentId: 'balance',
      cardParts: [
        { paymentId: 'balance', left: Money.of(198_997) },
        { paymentId: 'deposit', left: Money.of(299_570) },
      ],
    });
  });

  it('caps a direct card refund at what one payment has left', async () => {
    const { kit } = occasion(302_500, 90_750, 211_750);

    await expect(
      kit.refundOrder.execute({
        orderId: 'order-1',
        amount: Money.of(211_751),
        destination: 'card',
        reason: 'x',
        actorId: null,
        idempotencyKey: 'direct',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.REFUND_EXCEEDS_PAID,
      details: { refundableHalalas: 211_750 },
    });
  });
});
