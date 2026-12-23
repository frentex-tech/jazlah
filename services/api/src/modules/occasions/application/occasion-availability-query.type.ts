import type { OccasionFulfilment } from '../domain/occasion-fulfilment.type';

/** Whose and which fulfilment's availability; `addressId` is required for delivery (the DTO checks it). */
export type OccasionAvailabilityQuery = Readonly<{
  userId: string;
  fulfilment: OccasionFulfilment;
  addressId: string | null;
}>;
