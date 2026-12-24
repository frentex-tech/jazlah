import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { isAdhaCancelOpen } from './is-adha-cancel-open';

/**
 * A customer's cancel of an Eid al-Adha order needs `now ≤ cancelUntil` (contract §4.6);
 * after it ADHA_CANCEL_WINDOW_CLOSED with `{ cancelUntil }`. Null terms (not an Adha
 * order) pass. Admins are not bound by it.
 */
export function assertAdhaCancelOpen(
  terms: Readonly<{ cancelUntil: Date }> | null,
  now: Date,
): void {
  if (terms !== null && !isAdhaCancelOpen(terms, now)) {
    throw new AppError(ErrorCode.ADHA_CANCEL_WINDOW_CLOSED, {
      details: { cancelUntil: terms.cancelUntil.toISOString() },
    });
  }
}
