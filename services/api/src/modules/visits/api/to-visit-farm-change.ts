import type { VisitFarmChange } from '../domain/visit-farm-change.type';
import type { VisitFarmDto } from './dto/visit-farm.dto';

/** A validated farm of a write; null stays null, and instructions left out stay left out. */
export function toVisitFarmChange(
  farm: VisitFarmDto | null,
): VisitFarmChange | null {
  if (farm === null) return null;
  const { instructions } = farm;
  return {
    latitude: farm.latitude,
    longitude: farm.longitude,
    address: farm.address,
    ...(instructions === undefined
      ? {}
      : {
          instructions:
            instructions === null
              ? null
              : { ar: instructions.ar ?? null, en: instructions.en ?? null },
        }),
  };
}
