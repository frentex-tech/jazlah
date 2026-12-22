import type { Money } from '@common/money/money';
import type { CreatePaymentIntent } from '../payment.types';
import { paymentProviderUnavailable } from '../payment.errors';
import { HostedFakePaymentProvider } from './hosted-fake.provider';

/** Adds failure controls and observations to the hosted provider for tests only. */
export class FakePaymentProvider extends HostedFakePaymentProvider {
  readonly calls: {
    operation: 'create' | 'status' | 'refund';
    paymentId: string;
  }[] = [];
  failStatus = false;
  failCreate = false;
  failRefund = false;
  timeoutAfterCreate = false;
  statusAmount: Money | null = null;

  override async createIntent(request: CreatePaymentIntent) {
    this.calls.push({ operation: 'create', paymentId: request.paymentId });
    if (this.failCreate) throw paymentProviderUnavailable();
    const intent = await super.createIntent(request);
    if (this.timeoutAfterCreate) throw paymentProviderUnavailable();
    return intent;
  }

  override async getStatus(
    reference: { providerRef: string } | { merchantReferenceId: string },
  ) {
    this.calls.push({
      operation: 'status',
      paymentId:
        'providerRef' in reference
          ? reference.providerRef
          : reference.merchantReferenceId,
    });
    if (this.failStatus) throw paymentProviderUnavailable();
    const status = await super.getStatus(reference);
    return status === null || this.statusAmount === null
      ? status
      : { ...status, amount: this.statusAmount };
  }

  override refund(
    paymentId: string,
    providerRef: string,
    amount: Money,
    refundedBefore?: Money,
  ) {
    this.calls.push({ operation: 'refund', paymentId });
    if (this.failRefund) return Promise.reject(paymentProviderUnavailable());
    return super.refund(paymentId, providerRef, amount, refundedBefore);
  }

  override resolve(
    paymentId: string,
    decision: 'captured' | 'failed',
    callbackAmount?: Money,
  ) {
    const callback = super.resolve(paymentId, decision);
    if (callback === null || callbackAmount === undefined) return callback;
    const rawBody = Buffer.from(
      callback.rawBody
        .toString('utf8')
        .replace(
          /"amount":"[^"]+"/u,
          '"amount":"' + callbackAmount.toSarDecimal() + '"',
        ),
    );
    return {
      ...callback,
      rawBody,
      headers: {
        'x-fake-payment-signature': this.mac(rawBody).toString('hex'),
      },
    };
  }
}
