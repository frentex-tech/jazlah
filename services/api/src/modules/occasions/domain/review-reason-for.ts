import type { Money } from '@common/money/money';
import type { OccasionReviewReason } from './occasion-review-reason.type';
import type { OccasionSettings } from './occasion-settings.type';

/**
 * The review rule at `POST` (contract §3): more carcasses than `reviewThresholdCarcasses`,
 * else an estimate above `reviewThresholdHalalas`, else non-blank customer notes (the
 * `locationNote` does not count). The first that holds is the reason; null: quoted
 * automatically at the estimate.
 */
export function reviewReasonFor(
  request: Readonly<{
    carcasses: number;
    estimate: Money;
    notes: string | null;
  }>,
  settings: Pick<
    OccasionSettings,
    'reviewThresholdCarcasses' | 'reviewThresholdHalalas'
  >,
): Exclude<OccasionReviewReason, 'change_request'> | null {
  if (request.carcasses > settings.reviewThresholdCarcasses) return 'carcasses';
  if (request.estimate.halalas > settings.reviewThresholdHalalas)
    return 'amount';
  if ((request.notes ?? '').trim() !== '') return 'notes';
  return null;
}
