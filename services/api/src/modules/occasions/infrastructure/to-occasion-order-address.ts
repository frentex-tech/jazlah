import type { OrderAddressSnapshot } from '@modules/orders';
import type { OccasionRequest } from '../domain/occasion-request.type';

/** The order's address snapshot of a request's (see `OrdersOccasionOrderDesk`'s ASSUMPTION); null for pickup. */
export function toOccasionOrderAddress(
  request: OccasionRequest,
): OrderAddressSnapshot | null {
  const { address } = request;
  if (address === null) return null;
  return {
    label: address.label,
    location: { latitude: address.latitude, longitude: address.longitude },
    city: address.city,
    district: address.district,
    street: address.text,
    building: null,
    shortNationalAddress: null,
    driverInstructions: request.locationNote,
  };
}
