import type { OccasionPickupPoint } from '../occasion-pickup-point.type';

export const OCCASION_PICKUP_POINTS = Symbol('OCCASION_PICKUP_POINTS');

/** Where pickup requests are collected (the platform vendor's store). */
export interface OccasionPickupPoints {
  /** The platform vendor's pickup point; null while there is no platform vendor. */
  pickupPoint(): Promise<OccasionPickupPoint | null>;
}
