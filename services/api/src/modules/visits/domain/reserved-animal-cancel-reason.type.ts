import type { RESERVED_ANIMAL_CANCEL_REASONS } from './reserved-animal-cancel-reasons.constants';

export type ReservedAnimalCancelReason =
  (typeof RESERVED_ANIMAL_CANCEL_REASONS)[number];
