import type { Money } from '@common/money/money';
import type { OccasionActorType } from './occasion-actor-type.type';
import type { OccasionAddressSnapshot } from './occasion-address-snapshot.type';
import type { OccasionFulfilment } from './occasion-fulfilment.type';
import type { OccasionRequestEvent } from './occasion-request-event.type';
import type { OccasionRequestLine } from './occasion-request-line.type';
import type { OccasionRequestStatus } from './occasion-request-status.type';
import type { OccasionReviewReason } from './occasion-review-reason.type';
import type { OccasionTypeRef } from './occasion-type-ref.type';
import type { OccasionWindow } from './occasion-window.type';

/**
 * A customer's request for carcasses on one event day (`OC-<number>`), with its lines and
 * timeline. Its status changes only through the state machine
 * (`occasion-request.state-machine.ts` and the transition functions beside it).
 *
 * The quote fields (`quoted`, `carcassUnit`, `quoteNote`, `quotedAt`, `quotedById`,
 * `quoteExpiresAt`) are null while `needs_quote`. `services` and `delivery` are what the
 * total is made of now: the estimate's (services 0, the operations delivery fee) until an
 * admin quotes. An expired request keeps its quote.
 */
export type OccasionRequest = Readonly<{
  id: string;
  number: number;
  userId: string;
  type: OccasionTypeRef;
  status: OccasionRequestStatus;
  hostName: string;
  guestCount: number | null;
  /** The Riyadh day of the event, `yyyy-MM-dd`. */
  eventDate: string;
  window: OccasionWindow;
  fulfilment: OccasionFulfilment;
  /** Null for pickup. */
  address: OccasionAddressSnapshot | null;
  /** Null for pickup, or once the saved address is deleted. */
  savedAddressId: string | null;
  locationNote: string | null;
  notes: string | null;
  /** In position order. */
  lines: readonly OccasionRequestLine[];
  /** Σ lines at `estimateUnit` + cook extras + the estimate's delivery. Never changes. */
  estimate: Money;
  quoted: Money | null;
  /** Null on an automatic quote. */
  carcassUnit: Money | null;
  services: Money;
  delivery: Money;
  quoteNote: string | null;
  quotedAt: Date | null;
  /** Null on an automatic quote. */
  quotedById: string | null;
  quoteExpiresAt: Date | null;
  /** The settings' deposit share when it was quoted; null until then. */
  depositPct: number | null;
  /** Null when quoted automatically. */
  reviewReason: OccasionReviewReason | null;
  changeRequestNote: string | null;
  /** Null until the first payment makes the order (#122). */
  orderId: string | null;
  cancelledBy: OccasionActorType | null;
  cancelReason: string | null;
  /** Oldest first. */
  events: readonly OccasionRequestEvent[];
  createdAt: Date;
  updatedAt: Date;
}>;
