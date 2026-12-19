import { Money } from '@common/money/money';
import { FakePaymentProvider } from './fake.provider';

const paymentId = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';
const request = {
  paymentId,
  amount: Money.of(1999),
  returnUrl: 'https://example.test/return',
  callbackUrl: 'https://example.test/v1/webhooks/payments/fake',
  lang: 'en',
} as const;

describe('FakePaymentProvider', () => {
  it('signs the exact callback bytes and rejects changed amounts and other fields', async () => {
    const provider = new FakePaymentProvider();
    await provider.createIntent(request);
    const callback = provider.resolve(paymentId, 'captured');
    if (callback === null) throw new Error('Fake session missing');

    expect(provider.verifyWebhook(callback.headers, callback.rawBody)).toBe(
      true,
    );
    expect(provider.parseWebhook(callback.rawBody).amount).toEqual(
      request.amount,
    );
    for (const [before, after] of [
      ['19.99', '99.99'],
      ['captured', 'failed'],
    ]) {
      const altered = Buffer.from(
        callback.rawBody.toString('utf8').replace(before, after),
      );
      expect(provider.verifyWebhook(callback.headers, altered)).toBe(false);
    }
  });

  it('allows a timed-out creation to be recovered by the merchant reference', async () => {
    const provider = new FakePaymentProvider();
    provider.timeoutAfterCreate = true;
    await expect(provider.createIntent(request)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
    await expect(
      provider.getStatus({ merchantReferenceId: paymentId }),
    ).resolves.toMatchObject({
      providerRef: paymentId,
      status: 'initiated',
      amount: request.amount,
    });
    expect(provider.calls).toEqual([
      { operation: 'create', paymentId },
      { operation: 'status', paymentId },
    ]);
  });

  it('refunds part of a captured payment as Geidea does: adding up, repeats answered, never above the amount', async () => {
    const provider = new FakePaymentProvider();
    await provider.createIntent(request);
    provider.resolve(paymentId, 'captured');

    await expect(
      provider.refund(paymentId, paymentId, Money.of(500)),
    ).resolves.toMatchObject({ status: 'refunded' });
    // Already refunded at least this much: answered without refunding again.
    await expect(
      provider.refund(paymentId, paymentId, Money.of(500)),
    ).resolves.toMatchObject({ status: 'refunded' });
    expect((await provider.getStatus({ providerRef: paymentId }))?.status).toBe(
      'captured',
    );
    await expect(
      provider.refund(paymentId, paymentId, Money.of(1999)),
    ).rejects.toMatchObject({ code: 'PAYMENT_NOT_REFUNDABLE' });
    await expect(
      provider.refund(paymentId, paymentId, Money.of(1499)),
    ).resolves.toMatchObject({ status: 'refunded' });
    expect((await provider.getStatus({ providerRef: paymentId }))?.status).toBe(
      'refunded',
    );
  });

  it('refuses for good a refund of a payment it does not know or that was not captured', async () => {
    const provider = new FakePaymentProvider();
    await expect(
      provider.refund(paymentId, paymentId, Money.of(1)),
    ).rejects.toMatchObject({ code: 'PAYMENT_NOT_REFUNDABLE' });
    await provider.createIntent(request);
    await expect(
      provider.refund(paymentId, paymentId, Money.of(1)),
    ).rejects.toMatchObject({ code: 'PAYMENT_NOT_REFUNDABLE' });
  });
});
