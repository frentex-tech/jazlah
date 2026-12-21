import { Money } from '@common/money/money';
import { FakePaymentProvider } from '@integrations/payments/testing';
import {
  refundsTestKit,
  testOrder,
  testPayment,
} from './refunds-test-kit.fake';

/**
 * QA H-8: an order's synced `refundPending` equals what is refundable read live after
 * every money move: a partial cancel, card refunds sent and failed, one sent to the
 * wallet, a complaint's refund, the wallet part and the rest refunded.
 */
describe('refundPending stays what is refundable live', () => {
  it('after every money move of a cancelled card + wallet order', async () => {
    const provider = new FakePaymentProvider();
    await provider.createIntent({
      paymentId: 'payment-1',
      amount: Money.of(70_000),
      returnUrl: 'http://localhost/return',
      callbackUrl: 'http://localhost/v1/webhooks/payments/fake',
      lang: 'ar',
    });
    provider.resolve('payment-1', 'captured');
    const kit = refundsTestKit(provider);
    kit.orders.set(
      'order-1',
      testOrder({
        status: 'preparing',
        wallet: Money.of(10_000),
        total: Money.of(80_000),
      }),
    );
    const payment = testPayment({ amount: Money.of(70_000) });
    kit.payments.set('payment-1', payment);
    const steps: [string, number, number][] = [];
    const check = async (step: string) => {
      const order = kit.orders.get('order-1')!;
      const live =
        order.status === 'cancelled' || order.status === 'returned'
          ? (await kit.readRefundable.execute(order)).total
          : Money.zero();
      steps.push([step, order.refundPending.halalas, live.halalas]);
    };
    const refund = (
      amount: number | null,
      refundTo: 'card' | 'wallet',
      key: string,
    ) =>
      kit.refundReturned.execute({
        orderId: 'order-1',
        actorId: 'admin-1',
        reason: 'الباقي',
        refundTo,
        amount: amount === null ? null : Money.of(amount),
        idempotencyKey: key,
      });

    await kit.cancel.execute({
      orderId: 'order-1',
      actor: { type: 'admin', id: 'admin-1' },
      note: 'العميل طلب الإلغاء',
      refundTo: 'card',
      amount: Money.of(30_000),
      idempotencyKey: null,
    });
    await check('partial cancel to the card');
    await kit.send.execute(50);
    await check('card refund sent');
    await refund(20_000, 'card', 'second-card');
    await check('second partial card refund');
    // The provider no longer knows the payment: that card refund fails for good.
    kit.payments.set('payment-1', { ...payment, providerRef: null });
    await kit.send.execute(50);
    kit.payments.set('payment-1', payment);
    await check('card refund failed');
    const failed = kit.refunds.rows.find((row) => row.status === 'failed');
    expect(failed?.amount).toEqual(Money.of(20_000));
    await kit.toWallet.execute(failed!.id, 'admin-1');
    await check('failed card refund sent to the wallet');
    await kit.refundByChoice.execute({
      orderId: 'order-1',
      reason: 'C-1001',
      actorId: 'admin-1',
      idempotencyKey: 'complaint:c-1',
      amount: Money.of(5_000),
      choice: 'wallet',
    });
    await check('complaint refund to the wallet');
    await refund(null, 'card', 'the-rest');
    await check('the rest refunded');

    expect(steps).toEqual([
      ['partial cancel to the card', 50_000, 50_000],
      ['card refund sent', 50_000, 50_000],
      ['second partial card refund', 30_000, 30_000],
      ['card refund failed', 50_000, 50_000],
      ['failed card refund sent to the wallet', 30_000, 30_000],
      ['complaint refund to the wallet', 25_000, 25_000],
      ['the rest refunded', 0, 0],
    ]);
    // Never more than was paid: 70,000 card + 10,000 wallet.
    const kept = kit.refunds.rows.filter((row) => row.status !== 'failed');
    expect(Money.sum(kept.map((row) => row.amount))).toEqual(Money.of(80_000));
  });
});
