import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';

/**
 * A request's `city` (contract §5.3), the same in the list row and the detail: for delivery
 * the city the customer wrote (the same text in both languages), for pickup the pickup
 * point's city; null without one.
 */
export function toOccasionCity(
  request: Pick<OccasionRequest, 'fulfilment' | 'address'>,
  pickupPoint: Pick<OccasionPickupPoint, 'city'> | null,
): LocalizedText | null {
  if (request.fulfilment === 'pickup') return pickupPoint?.city ?? null;
  const city = request.address?.city ?? null;
  return city === null ? null : { ar: city, en: city };
}
