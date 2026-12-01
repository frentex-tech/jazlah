import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { Money } from '@common/money/money';
import type {
  CreatePaymentIntent,
  PaymentIntent,
  PaymentWebhookEvent,
  PaymentWebhookHeaders,
  ProviderRefund,
  ProviderStatus,
} from '../payment.types';
import type { PaymentProvider } from '../payment.port';
import { paymentProviderUnavailable } from '../payment.errors';

const callback = z
  .object({
    eventId: z.string().min(1),
    providerRef: z.string().uuid(),
    merchantReferenceId: z.string().uuid(),
    status: z.enum([
      'initiated',
      'captured',
      'failed',
      'cancelled',
      'refunded',
    ]),
    amount: z.string(),
    currency: z.literal('SAR'),
  })
  .strict();

/** In-memory fake for development and staging. Session and refund keys are payment IDs. */
export class HostedFakePaymentProvider implements PaymentProvider {
  readonly name = 'fake';
  private readonly signingKey = randomBytes(32);
  private readonly sessions = new Map<
    string,
    CreatePaymentIntent & ProviderStatus
  >();

  createIntent(request: CreatePaymentIntent): Promise<PaymentIntent> {
    const existing = this.sessions.get(request.paymentId);
    const redirectUrl = new URL(
      `fake/session/${request.paymentId}`,
      new URL('./', request.callbackUrl),
    ).href;
    if (existing === undefined) {
      this.sessions.set(request.paymentId, {
        ...request,
        providerRef: request.paymentId,
        redirectUrl,
        status: 'initiated',
      });
    }
    return Promise.resolve({ providerRef: request.paymentId, redirectUrl });
  }

  getStatus(
    reference: { providerRef: string } | { merchantReferenceId: string },
  ): Promise<ProviderStatus | null> {
    const paymentId =
      'providerRef' in reference
        ? reference.providerRef
        : reference.merchantReferenceId;
    const session = this.sessions.get(paymentId);
    return Promise.resolve(
      session === undefined
        ? null
        : {
            ...session,
          },
    );
  }

  refund(
    paymentId: string,
    providerRef: string,
    amount: Money,
  ): Promise<ProviderRefund> {
    const session = this.sessions.get(providerRef);
    if (
      session === undefined ||
      paymentId !== session.paymentId ||
      !amount.equals(session.amount) ||
      (session.status !== 'captured' && session.status !== 'refunded')
    ) {
      return Promise.reject(paymentProviderUnavailable());
    }
    session.status = 'refunded';
    return Promise.resolve({ providerRef: paymentId, status: 'refunded' });
  }

  verifyWebhook(headers: PaymentWebhookHeaders, rawBody: Buffer): boolean {
    const signature = headers['x-fake-payment-signature'];
    if (typeof signature !== 'string' || !/^[0-9a-f]{64}$/u.test(signature))
      return false;
    return timingSafeEqual(Buffer.from(signature, 'hex'), this.mac(rawBody));
  }

  parseWebhook(rawBody: Buffer): PaymentWebhookEvent {
    try {
      const payload = callback.parse(JSON.parse(rawBody.toString('utf8')));
      return {
        eventId: payload.eventId,
        providerRef: payload.providerRef,
        merchantReferenceId: payload.merchantReferenceId,
        status: payload.status,
        amount: Money.fromSarDecimal(payload.amount, payload.currency),
      };
    } catch {
      throw paymentProviderUnavailable();
    }
  }

  session(paymentId: string): Readonly<CreatePaymentIntent> | null {
    return this.sessions.get(paymentId) ?? null;
  }

  resolve(paymentId: string, decision: 'captured' | 'failed') {
    const session = this.sessions.get(paymentId);
    if (session === undefined) return null;
    if (session.status === 'initiated') session.status = decision;
    const eventStatus =
      session.status === 'refunded' ? 'captured' : session.status;
    const rawBody = Buffer.from(
      JSON.stringify({
        eventId: `${paymentId}:${eventStatus}`,
        providerRef: paymentId,
        merchantReferenceId: paymentId,
        status: eventStatus,
        amount: session.amount.toSarDecimal(),
        currency: 'SAR',
      }),
    );
    return {
      rawBody,
      headers: {
        'x-fake-payment-signature': this.mac(rawBody).toString('hex'),
      },
      callbackUrl: session.callbackUrl,
      returnUrl: session.returnUrl,
    };
  }

  protected mac(rawBody: Buffer): Buffer {
    return createHmac('sha256', this.signingKey).update(rawBody).digest();
  }
}
