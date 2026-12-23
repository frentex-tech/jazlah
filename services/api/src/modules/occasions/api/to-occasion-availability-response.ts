import type { OccasionAvailabilityView } from '../application/occasion-availability-view.type';
import type { OccasionAvailabilityResponseDto } from './dto/occasion-availability-response.dto';

/** The availability of a fulfilment as the date and window pickers read it. */
export function toOccasionAvailabilityResponse(
  view: OccasionAvailabilityView,
): OccasionAvailabilityResponseDto {
  return {
    covered: view.covered,
    earliestDate: view.availability.earliestDate,
    days: [...view.availability.days],
    arrivalWindows: [...view.arrivalWindows],
    pickupPoint: view.pickupPoint,
  };
}
