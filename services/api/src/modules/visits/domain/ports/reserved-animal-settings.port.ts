export const RESERVED_ANIMAL_SETTINGS = Symbol('RESERVED_ANIMAL_SETTINGS');

/** The visit settings an animal reads at registration (animals.md §6, the `visit_settings` row). */
export interface ReservedAnimalSettings {
  /** `depositPayHours`: hours from registration to pay the deposit. */
  depositPayHours(): Promise<number>;
}
