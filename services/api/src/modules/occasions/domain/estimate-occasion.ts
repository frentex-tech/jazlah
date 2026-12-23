import { Money } from '@common/money/money';
import { countOccasionCarcasses } from './count-occasion-carcasses';
import type { OccasionEstimate } from './occasion-estimate.type';
import type { OccasionPricingInput } from './occasion-pricing-input.type';
import type { OccasionSettings } from './occasion-settings.type';
import { priceOccasion } from './price-occasion';
import { reviewReasonFor } from './review-reason-for';
import { splitOccasionDeposit } from './split-occasion-deposit';

/**
 * A request priced at its estimate (contract §4.1): the lines at their estimate price,
 * no services, the operations delivery fee (0 for pickup); split at the settings'
 * deposit share, and judged by the review rule (`notes` null for `/estimate`).
 */
export function estimateOccasion(
  request: Readonly<{
    lines: OccasionPricingInput['lines'];
    delivery: Money;
    notes: string | null;
  }>,
  settings: OccasionSettings,
): OccasionEstimate {
  const pricing = priceOccasion({
    lines: request.lines,
    services: Money.zero(),
    delivery: request.delivery,
  });
  return {
    ...pricing,
    ...splitOccasionDeposit(pricing.total, settings.depositPct),
    depositPct: settings.depositPct,
    reviewReason: reviewReasonFor(
      {
        carcasses: countOccasionCarcasses(request.lines),
        estimate: pricing.total,
        notes: request.notes,
      },
      settings,
    ),
  };
}
