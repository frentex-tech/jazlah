import type { PageRequest } from '@common/pagination/page-request.type';
import type { ReservedAnimalStatus } from '../domain/reserved-animal-status.type';

/** The customer's animals, newest registered first (animals.md §3.3, §4.2). */
export type ListMyReservedAnimalsQuery = Readonly<{
  userId: string;
  status: ReservedAnimalStatus | null;
  page: PageRequest;
}>;
