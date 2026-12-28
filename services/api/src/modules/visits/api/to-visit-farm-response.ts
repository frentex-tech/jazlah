import type { VisitFarm } from '../domain/visit-farm.type';
import type { VisitFarmResponseDto } from './dto/visit-farm-response.dto';
import { visitDirectionsUrl } from './visit-directions-url';

/**
 * A farm as the schedule routes show it (§3.2): the phone is never shown here (only in
 * a customer's own active booking); the instructions only where `withInstructions`
 * (the settings and the admin list, not the public lists).
 */
export function toVisitFarmResponse(
  farm: VisitFarm,
  withInstructions: boolean,
): VisitFarmResponseDto {
  return {
    latitude: farm.latitude,
    longitude: farm.longitude,
    address: farm.address,
    instructions:
      withInstructions && farm.instructions !== null
        ? { ...farm.instructions }
        : null,
    phone: null,
    directionsUrl: visitDirectionsUrl(farm.latitude, farm.longitude),
  };
}
