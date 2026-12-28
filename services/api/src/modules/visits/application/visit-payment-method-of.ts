import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentProviderService } from '@integrations/payments';

/**
 * How a visit fee is paid (visits.md §4.1): `wallet` while the wallet flag is on, `mada`
 * or `card` with an active provider; anything else (`applepay`, until it ships) is 422
 * PAYMENT_METHOD_NOT_AVAILABLE.
 */
export function visitPaymentMethodOf(
  method: string,
  walletEnabled: boolean,
  provider: PaymentProviderService['activeProvider'],
):
  | Readonly<{ kind: 'wallet' }>
  | Readonly<{
      kind: 'online';
      method: 'mada' | 'card';
      provider: NonNullable<PaymentProviderService['activeProvider']>;
    }> {
  if (method === 'wallet' && walletEnabled) return { kind: 'wallet' };
  if ((method === 'mada' || method === 'card') && provider !== undefined)
    return { kind: 'online', method, provider };
  throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
    details: { method },
  });
}
