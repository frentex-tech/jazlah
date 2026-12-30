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
   * live animal took the booking's credit meanwhile (a retry reads `hasTakenCredit` true).
   */
  create(animal: NewReservedAnimal): Promise<ReservedAnimal>;

  /** Whether any animal ever took this booking's visit-fee credit, cancelled ones included (usable once, §4.4). */
  hasTakenCredit(bookingId: string): Promise<boolean>;

  /** Which of these bookings had their credit taken by an animal, cancelled ones included (the booking views, #1068). */
  bookingsWithTakenCredit(
    bookingIds: readonly string[],
  ): Promise<ReadonlySet<string>>;

  /** Every animal registered from this booking, cancelled ones included, oldest `registeredAt` first, then id (animals.md §4.5). */
  listForBooking(bookingId: string): Promise<ReservedAnimal[]>;

  findById(id: string): Promise<ReservedAnimal | null>;

  /** The customer's own animal; null for none or another customer's. */
  findForUser(id: string, userId: string): Promise<ReservedAnimal | null>;

  /** The vendor's own animal; null for none or another vendor's. */
  findForVendor(id: string, vendorId: string): Promise<ReservedAnimal | null>;

  /** The animal with its row locked (`SELECT … FOR UPDATE`) for the rest of the transaction; null for none. */
  lockForWrite(id: string): Promise<ReservedAnimal | null>;

  /** Writes a locked animal after a transition; answers it as stored. */
  save(animal: ReservedAnimal): Promise<ReservedAnimal>;

  /** The animal whose current schedule order this is; null for none. */
  findByOrderId(orderId: string): Promise<ReservedAnimal | null>;

  /** The animal linked to this occasion request (`linked_occasion`, or `slaughtered` through it); null for none or one released. */
  findByOccasionRequestId(requestId: string): Promise<ReservedAnimal | null>;

  /** Adds a schedule order to the animal's order history (`reserved_animal_orders`, `previousOrderIds`). */
  recordOrder(animalId: string, orderId: string): Promise<void>;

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
