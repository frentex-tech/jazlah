import type { ReservedAnimalStatus } from './reserved-animal-status.type';

/** The list query (animals.md §4.1, §4.2); `bookingId` is the vendor's only. */
export type ReservedAnimalListFilter = Readonly<{
  status?: ReservedAnimalStatus;
  bookingId?: string;
}>;
