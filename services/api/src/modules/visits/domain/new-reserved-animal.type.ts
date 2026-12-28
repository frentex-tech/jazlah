import type { ReservedAnimal } from './reserved-animal.type';

/** A registered animal before it is stored: the repository gives the id, number and `updatedAt`. */
export type NewReservedAnimal = Omit<
  ReservedAnimal,
  'id' | 'number' | 'updatedAt'
>;
