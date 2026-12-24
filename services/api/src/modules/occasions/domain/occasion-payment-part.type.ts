import type { Money } from '@common/money/money';
import type { OCCASION_PAYMENT_METHODS } from './occasion-payment-methods.constants';
import type { OCCASION_PAYMENT_PART_KINDS } from './occasion-payment-part-kinds.constants';
import type { OCCASION_PAYMENT_PART_STATUSES } from './occasion-payment-part-statuses.constants';

/** One part of the detail's `payments[]` (`occasionPaymentParts`). */
export type OccasionPaymentPart = Readonly<{
  part: (typeof OCCASION_PAYMENT_PART_KINDS)[number];
  status: (typeof OCCASION_PAYMENT_PART_STATUSES)[number];
  amount: Money;
  /** Refunded of it so far (a partial refund shows here while the part stays `paid`). */
  refunded: Money;
  /** How it was paid, or `cod`; null until then. */
  method: (typeof OCCASION_PAYMENT_METHODS)[number] | null;
  paidAt: Date | null;
  /** When the balance opened (the deposit's capture); null for the other parts and before it. */
  opensAt: Date | null;
}>;
