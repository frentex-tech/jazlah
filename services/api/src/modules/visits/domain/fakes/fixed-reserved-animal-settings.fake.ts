import type { ReservedAnimalSettings } from '../ports/reserved-animal-settings.port';

/** ReservedAnimalSettings with a fixed value (unit tests only); 48 hours unless set. */
export class FixedReservedAnimalSettings implements ReservedAnimalSettings {
  hours = 48;

  depositPayHours(): Promise<number> {
    return Promise.resolve(this.hours);
  }
}
