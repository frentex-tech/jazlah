import type { Money } from '@common/money/money';
import type { OCCASION_PAYMENT_PART_KINDS } from './occasion-payment-part-kinds.constants';
import type { OCCASION_PAYMENT_PART_STATUSES } from './occasion-payment-part-statuses.constants';

/** One part of the detail's `payments[]`. */
export type OccasionPaymentPart = Readonly<{
  part: (typeof OCCASION_PAYMENT_PART_KINDS)[number];
  status: (typeof OCCASION_PAYMENT_PART_STATUSES)[number];
  amount: Money;
}>;
