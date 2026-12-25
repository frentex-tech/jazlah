import type { OrderAddressSnapshot } from '@modules/orders';
import type { OccasionRequest } from '../domain/occasion-request.type';

/**
 * The order's address snapshot of a request's (see `OrdersOccasionOrderDesk`'s ASSUMPTION);
 * null for pickup. Readers join district, street, building and city, so each part goes in
 * its own field once; a snapshot taken before the street was kept apart (QA N-8) gives its
 * one-line `text` (which holds the city and district already) as the street, with no city
 * or district, so nothing shows twice.
 */
export function toOccasionOrderAddress(
  request: OccasionRequest,
): OrderAddressSnapshot | null {
  const { address } = request;
  if (address === null) return null;
  const split = address.street !== undefined;
  return {
    label: address.label,
    location: { latitude: address.latitude, longitude: address.longitude },
    city: split ? address.city : null,
    district: split ? address.district : null,
    street: split ? (address.street ?? null) : address.text,
    building: split ? (address.building ?? null) : null,
    shortNationalAddress: null,
    driverInstructions: request.locationNote,
  };
}
