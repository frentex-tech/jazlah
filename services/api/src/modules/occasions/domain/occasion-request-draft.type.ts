import type { Money } from '@common/money/money';
import type { NewOccasionRequestLine } from './new-occasion-request-line.type';
import type { OccasionRequest } from './occasion-request.type';

/**
 * A validated, priced `POST` (lines at their estimate price, `unit` = `estimateUnit`), before
 * the review rule decides it (`openOccasionRequest`). `delivery` is the operations
 * `deliveryFeeHalalas` for delivery, zero for pickup.
 */
export type OccasionRequestDraft = Pick<
  OccasionRequest,
  | 'userId'
  | 'hostName'
  | 'guestCount'
  | 'eventDate'
  | 'window'
  | 'fulfilment'
  | 'address'
  | 'savedAddressId'
  | 'locationNote'
  | 'notes'
> &
  Readonly<{
    typeId: string;
    lines: readonly NewOccasionRequestLine[];
    delivery: Money;
  }>;
