import type { AnimalOptionsView } from '../application/animal-options-view.type';
import { ANIMAL_PACKAGING_NAMES } from './animal-packaging-names.constants';
import type { AnimalOptionsResponseDto } from './dto/animal-options-response.dto';

/**
 * The slaughter choices as the contract shows them (animals.md §4.3, B8). Pickup is
 * listed only when the product and the store both offer it. ASSUMPTION: the catalog has
 * no default cut or packaging, so the first of each, in the catalog's order, is the
 * default.
 */
export function toAnimalOptionsResponse(
  view: AnimalOptionsView,
): AnimalOptionsResponseDto {
  const { product, pickup } = view;
  const pickupOffered = pickup.isOffered && product.fulfilment !== 'delivery';
  return {
    cuttingStyles: product.cuttings.map((cutting, index) => ({
      id: cutting.cuttingStyleId,
      nameAr: cutting.name.ar,
      nameEn: cutting.name.en,
      isDefault: index === 0,
    })),
    packagings: product.packagings.map((option, index) => ({
      packaging: option.packaging,
      nameAr: ANIMAL_PACKAGING_NAMES[option.packaging].ar,
      nameEn: ANIMAL_PACKAGING_NAMES[option.packaging].en,
      priceHalalas: option.extraPrice.halalas,
      isDefault: index === 0,
    })),
    exclusionItems: product.exclusions.map((item) => ({
      id: item.id,
      nameAr: item.name.ar,
      nameEn: item.name.en,
    })),
    fulfilmentMethods: [
      ...(product.fulfilment === 'pickup' ? [] : (['delivery'] as const)),
      ...(pickupOffered ? (['pickup'] as const) : []),
    ],
    pickupPoint: pickupOffered
      ? {
          name: { ...pickup.point.name },
          address:
            pickup.point.address === null ? null : { ...pickup.point.address },
          location:
            pickup.point.location === null
              ? null
              : { ...pickup.point.location },
          phone: pickup.point.phone,
          // Null until a day is chosen (B8).
          hours: null,
        }
      : null,
  };
}
