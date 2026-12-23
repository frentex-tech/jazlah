import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionPickupPointResponseDto } from './dto/occasion-pickup-point-response.dto';

/** The pickup point as the contract shows it (§5.4); its `city` is the request's `city`, not repeated here. */
export function toOccasionPickupPointResponse(
  point: OccasionPickupPoint | null,
): OccasionPickupPointResponseDto | null {
  if (point === null) return null;
  return {
    name: point.name,
    address: point.address,
    latitude: point.latitude,
    longitude: point.longitude,
  };
}
