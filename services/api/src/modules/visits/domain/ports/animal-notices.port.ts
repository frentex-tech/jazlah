import type { ReservedAnimal } from '../reserved-animal.type';

export const ANIMAL_NOTICES = Symbol('ANIMAL_NOTICES');

/**
 * The animal's push + inbox notices (animals.md §7), written to the notifications outbox
 * inside the caller's transaction and keyed by the animal id and kind, so a repeat sends
 * nothing twice. Route `animal` with the animal id.
 */
export interface AnimalNotices {
  /** `animal_registered` to the customer (the deposit-0 text when `depositDueAt` is null). */
  registered(animal: ReservedAnimal): Promise<void>;
  /** `animal_deposit_due_soon` to the customer, once; `{hours}` counted from `now`. */
  depositDueSoon(animal: ReservedAnimal, now: Date): Promise<void>;
  /** `animal_deposit_paid` to the customer and the vendor. */
  depositPaid(animal: ReservedAnimal): Promise<void>;
  /** `animal_deposit_expired` to the customer and the vendor. */
  depositExpired(animal: ReservedAnimal): Promise<void>;
  /** `animal_cancelled_by_vendor` to the customer (the refund text when `refundStatus` is set). */
  cancelledByVendor(animal: ReservedAnimal): Promise<void>;
  /** `animal_cancelled_by_customer` to the vendor. */
  cancelledByCustomer(animal: ReservedAnimal): Promise<void>;
}
