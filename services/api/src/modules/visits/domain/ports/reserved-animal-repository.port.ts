import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewReservedAnimal } from '../new-reserved-animal.type';
import type { ReservedAnimal } from '../reserved-animal.type';
import type { ReservedAnimalListFilter } from '../reserved-animal-list-filter.type';

export const RESERVED_ANIMALS = Symbol('RESERVED_ANIMALS');

/**
 * The animals (table `reserved_animals`). Writes run inside the caller's transaction;
 * take `lockForWrite` first. Lists are newest `registeredAt` first, then id (the cursor's
 * `createdAt` carries `registeredAt`).
 */
export interface ReservedAnimalRepository {
  /**
   * Stores a registered animal; the number comes from the sequence. ANIMAL_TAG_TAKEN when
   * a live animal of the vendor has the tag (any case); TRANSACTION_CONFLICT when another
   * live animal took the booking's credit meanwhile (a retry reads `hasLiveCredit` true).
   */
  create(animal: NewReservedAnimal): Promise<ReservedAnimal>;

  /** Whether a live (not cancelled) animal took this booking's visit-fee credit. */
  hasLiveCredit(bookingId: string): Promise<boolean>;

  findById(id: string): Promise<ReservedAnimal | null>;

  /** The customer's own animal; null for none or another customer's. */
  findForUser(id: string, userId: string): Promise<ReservedAnimal | null>;

  /** The vendor's own animal; null for none or another vendor's. */
  findForVendor(id: string, vendorId: string): Promise<ReservedAnimal | null>;

  /** The animal with its row locked (`SELECT … FOR UPDATE`) for the rest of the transaction; null for none. */
  lockForWrite(id: string): Promise<ReservedAnimal | null>;

  /** Writes a locked animal after a transition; answers it as stored. */
  save(animal: ReservedAnimal): Promise<ReservedAnimal>;

  listForUser(
    userId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>>;

  listForVendor(
    vendorId: string,
    filter: ReservedAnimalListFilter,
    page: PageRequest,
  ): Promise<Page<ReservedAnimal>>;
}
