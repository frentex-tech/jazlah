import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';
import type { OccasionLinePrice } from '../domain/occasion-line-price.type';
import type { OccasionLineResponseDto } from './dto/occasion-line-response.dto';

/** A line with its price (`priceOccasion`); `id` null in an estimate. */
export function toOccasionLineResponse(
  line: NewOccasionRequestLine,
  id: string | null,
  price: OccasionLinePrice,
): OccasionLineResponseDto {
  const { names } = line;
  return {
    id,
    productId: line.productId,
    name: names.name,
    imageUrl: names.imageUrl,
    size: names.size,
    cutting: names.cutting,
    packaging: line.packaging,
    exclusions: [...names.exclusions],
    cookDish:
      names.cookDish === null
        ? null
        : { ...names.cookDish, extraHalalas: line.cookExtraPerUnit.halalas },
    quantity: line.quantity,
    estimateUnitPriceHalalas: line.estimateUnit.halalas,
    unitPriceHalalas: line.unit.halalas,
    cookExtraHalalas: price.cook.halalas,
    totalHalalas: price.line.add(price.cook).halalas,
    reservedAnimalId: line.names.reservedAnimalId ?? null,
  };
}
