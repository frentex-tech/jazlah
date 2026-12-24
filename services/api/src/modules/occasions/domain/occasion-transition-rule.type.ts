import type { OccasionAction } from './occasion-action.type';
import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionRequestStatus } from './occasion-request-status.type';

/** A row of the request's transition table (contract §3). */
export type OccasionTransitionRule = Readonly<{
  action: OccasionAction;
  from: readonly OccasionRequestStatus[];
  /** The status the action itself moves to; null when it leaves it (a payment start: the capture moves it). */
  to: OccasionRequestStatus | null;
  who: OccasionActorType;
  /** Only while `now` is before `quoteExpiresAt` (accepting, a first payment). */
  beforeQuoteExpiry?: true;
  /** Only once `quoteExpiresAt` has passed (the expiry job). */
  afterQuoteExpiry?: true;
  /** Only while the request has no order. */
  withoutOrder?: true;
  /** Only once the request has its order (#122). */
  withOrder?: true;
  /** Only while its order can still be cancelled by the customer (`OccasionActionContext`). */
  orderCancellable?: true;
  /** Only while the balance may be paid in cash (`OccasionActionContext`). */
  codBalance?: true;
}>;
