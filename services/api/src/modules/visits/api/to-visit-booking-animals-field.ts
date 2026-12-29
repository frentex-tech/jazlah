import type { VisitBookingDetailView } from '../application/visit-booking-detail-view.type';
import type { VisitBookingView } from '../application/visit-booking-view.type';
import type { VisitBookingAnimalResponseDto } from './dto/visit-booking-animal-response.dto';
import { toVisitBookingAnimalResponse } from './to-visit-booking-animal-response';

/** `{ animals }` for a booking detail view (animals.md §4.5); `{}` for a list row, which leaves the key out. */
export function toVisitBookingAnimalsField(
  view: VisitBookingView | VisitBookingDetailView,
): { animals?: VisitBookingAnimalResponseDto[] } {
  return 'animals' in view
    ? { animals: view.animals.map(toVisitBookingAnimalResponse) }
    : {};
}
