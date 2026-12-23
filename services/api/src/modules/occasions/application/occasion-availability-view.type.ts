import type { OccasionAvailability } from '../domain/occasion-availability.type';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionWindow } from '../domain/occasion-window.type';

/** The event days and windows a request can choose (contract §5.1, availability). */
export type OccasionAvailabilityView = Readonly<{
  /** Whether we deliver to the address; always true for pickup. False: no days. */
  covered: boolean;
  availability: OccasionAvailability;
  arrivalWindows: readonly OccasionWindow[];
  /** The pickup point for pickup; null for delivery. */
  pickupPoint: OccasionPickupPoint | null;
}>;
