import type { OccasionPickupPoint } from '../occasion-pickup-point.type';
import type { OccasionPickupPoints } from '../ports/occasion-pickup-points.port';

/** OccasionPickupPoints answering one fixed point (unit tests only). */
export class FixedOccasionPickupPoints implements OccasionPickupPoints {
  constructor(
    public point: OccasionPickupPoint | null = {
      name: { ar: 'جزلة', en: 'Jazlah' },
      city: { ar: 'الرياض', en: 'الرياض' },
      address: { ar: 'الرياض، العليا', en: 'Riyadh, Olaya' },
      latitude: 24.7,
      longitude: 46.68,
    },
  ) {}

  pickupPoint(): Promise<OccasionPickupPoint | null> {
    return Promise.resolve(this.point);
  }
}
