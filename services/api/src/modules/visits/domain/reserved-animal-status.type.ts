import type { RESERVED_ANIMAL_STATUSES } from './reserved-animal-statuses.constants';

export type ReservedAnimalStatus = (typeof RESERVED_ANIMAL_STATUSES)[number];
