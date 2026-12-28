import type { PageRequest } from '@common/pagination/page-request.type';
import type { ReservedAnimalStatus } from '../domain/reserved-animal-status.type';

/** The vendor's animals, newest registered first (animals.md §3.3, §4.1). */
export type ListVendorReservedAnimalsQuery = Readonly<{
  vendorId: string;
  status: ReservedAnimalStatus | null;
  bookingId: string | null;
  page: PageRequest;
}>;
