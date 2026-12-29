import type { ReservedAnimal } from '../reserved-animal.type';

export const ANIMAL_DEPOSIT_REFUNDS = Symbol('ANIMAL_DEPOSIT_REFUNDS');

/**
 * Refunds a vendor-cancelled animal's paid deposit in full to its method (animals.md
 * §4.1): a wallet credit (`animal_deposit_refund`) at once, or one provider refund of the
 * captured card/mada payment through the outbox (`payments.animal-deposit-refund`). Runs
 * inside the caller's transaction and is keyed by the animal, so a repeat refunds nothing
 * twice. Called only with `refundStatus` set (`ReservedAnimalStateMachine.cancelByVendor`).
 */
export interface AnimalDepositRefunds {
  refund(animal: ReservedAnimal): Promise<void>;
}
