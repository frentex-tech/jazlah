import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** A request as a detail shows it (`loadOccasionView`): the customer's and the admin's. */
export type OccasionView = Readonly<{
  request: OccasionRequest;
  /** The platform vendor's pickup point for a pickup request; null for delivery (or no platform vendor). */
  pickupPoint: OccasionPickupPoint | null;
  /** The timeline actors' names by user id; an actor left out has none. */
  actorNames: ReadonlyMap<string, string>;
  /** When it was read: what `allowedActions` and the payment parts are judged at. */
  now: Date;
}>;
