import type { OccasionDepositSplit } from './occasion-deposit-split.type';
import type { OccasionPricing } from './occasion-pricing.type';
import type { OccasionReviewReason } from './occasion-review-reason.type';

/** A request priced at `POST` or `/estimate`, with the review rule's verdict. */
export type OccasionEstimate = OccasionPricing &
  OccasionDepositSplit &
  Readonly<{
    depositPct: number;
    /** Null: quoted automatically at the estimate. */
    reviewReason: Exclude<OccasionReviewReason, 'change_request'> | null;
  }>;
