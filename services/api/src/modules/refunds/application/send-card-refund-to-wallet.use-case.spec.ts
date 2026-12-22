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

/** A pending card refund of 123.45 SAR made at the kit's `now`. */
async function setUp() {
  const kit = refundsTestKit(new FakePaymentProvider(), replaying());
  kit.orders.set('order-1', testOrder());
  kit.payments.set('payment-1', testPayment());
  const card = await kit.refundOrder.execute({
    orderId: 'order-1',
    amount: Money.of(12_345),
    destination: 'card',
    reason: 'قطعة ناقصة',
    actorId: null,
    idempotencyKey: 'card',
  });
  return { kit, cardId: card.refundId };
}

describe('SendCardRefundToWalletUseCase', () => {
  it('sends a failed card refund to the wallet once, told to finance and audited', async () => {
    const { kit, cardId } = await setUp();
    await kit.refunds.markFailed(cardId);

    const first = await kit.toWallet.execute(cardId, 'admin-1');
    const again = await kit.toWallet.execute(cardId, 'admin-1');

    expect(again).toEqual(first);
    expect(first).toMatchObject({
      status: 'succeeded',
      destination: 'wallet',
      amountHalalas: 12_345,
    });
    expect(kit.refunds.rows.map((row) => row.status)).toEqual([
      'failed',
      'succeeded',
    ]);
    expect(kit.movements).toEqual([
      expect.objectContaining({
        userId: 'user-1',
        kind: 'order_refund',
        amount: Money.of(12_345),
        referenceId: first.refundId,
        actorId: 'admin-1',
      }),
    ]);
    expect(kit.outbox).toEqual([
      expect.objectContaining({ key: `finance-refund:${first.refundId}` }),
      expect.objectContaining({ key: `loyalty-refund:${first.refundId}` }),
    ]);
    expect(kit.audit.rows).toEqual([
      expect.objectContaining({
        actorId: 'admin-1',
        action: 'refunds.card_refund.to_wallet',
        entityId: 'order-1',
        metadata: {
          refundId: cardId,
          walletRefundId: first.refundId,
          amountHalalas: 12_345,
        },
      }),
    ]);
  });

  it('takes a card refund still pending after a day, so the job leaves it', async () => {
    const { kit, cardId } = await setUp();
    kit.clock.set(new Date('2026-12-21T09:00:01Z'));

    await kit.toWallet.execute(cardId, 'admin-1');

    expect(kit.refunds.rows[0]?.status).toBe('failed');
    expect(await kit.refunds.pendingCard(50)).toEqual([]);
  });

  it('refuses a card refund pending less than a day, a wallet refund and an unknown one', async () => {
    const { kit, cardId } = await setUp();
    await expect(kit.toWallet.execute(cardId, 'admin-1')).rejects.toMatchObject(
      { code: 'REFUND_NOT_REDIRECTABLE', details: { status: 'pending' } },
    );
    const wallet = await kit.refundOrder.execute({
      orderId: 'order-1',
      amount: Money.of(100),
      destination: 'wallet',
      reason: 'x',
      actorId: null,
      idempotencyKey: 'wallet',
    });
    await expect(
      kit.toWallet.execute(wallet.refundId, 'admin-1'),
    ).rejects.toMatchObject({
      code: 'REFUND_NOT_REDIRECTABLE',
      details: { status: 'succeeded' },
    });
    await expect(
      kit.toWallet.execute('00000000-0000-4000-8000-000000000099', 'admin-1'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(kit.refunds.rows[0]?.status).toBe('pending');
    expect(kit.audit.rows).toEqual([]);
  });

  it('refuses to-wallet when a second refund already returned the order (#748)', async () => {
    const { kit, cardId } = await setUp();
    await kit.refunds.markFailed(cardId);
    // Second refund returns the full captured amount (100_000 halalas).
    await kit.refundOrder.execute({
      orderId: 'order-1',
      amount: Money.of(100_000),
      destination: 'wallet',
      reason: 'second_refund',
      actorId: 'admin-1',
      idempotencyKey: 'second-refund-full',
    });

    await expect(kit.toWallet.execute(cardId, 'admin-1')).rejects.toMatchObject(
      {
        code: 'REFUND_EXCEEDS_PAID',
        details: { refundableHalalas: 0 },
      },
    );
  });
});
