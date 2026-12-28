import { formatAnimalNumber } from '../domain/format-animal-number';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { VisitBookingAnimalResponseDto } from './dto/visit-booking-animal-response.dto';

/** An animal as the booking detail lists it (animals.md §4.5). */
export function toVisitBookingAnimalResponse(
  animal: ReservedAnimal,
): VisitBookingAnimalResponseDto {
  return {
    id: animal.id,
    number: formatAnimalNumber(animal.number),
    status: animal.status,
    tagNumber: animal.tagNumber,
    agreedPriceHalalas: animal.agreedPrice.halalas,
  };
}
