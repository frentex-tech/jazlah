import type { Money } from '@common/money/money';
import type { ReservedAnimalPayment } from '../reserved-animal-payment.type';
import type { ReservedAnimalPaymentMethods } from '../reserved-animal-payment-methods.type';

export const RESERVED_ANIMAL_PAYMENT_VIEWS = Symbol(
  'RESERVED_ANIMAL_PAYMENT_VIEWS',
);

/** What the animal views show of deposit payments (the payments and wallet modules); reads only. */
export interface ReservedAnimalPaymentViews {
  /** Each animal's captured deposit payment, else its latest attempt, by animal id; animals without one are left out. */
  latestDepositsOf(
    animalIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalPayment>>;
  /** The deposit's methods for this customer (`wallet` only while its flag is on). */
  depositMethodsFor(
    userId: string,
    deposit: Money,
  ): Promise<ReservedAnimalPaymentMethods>;
}
