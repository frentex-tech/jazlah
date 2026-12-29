import type { AnimalDepositPaymentView } from './animal-deposit-payment-view.type';

/** What paying a deposit answers: the animal to read again, and the card/mada attempt (null for the wallet). */
export type AnimalDepositPaymentResult = Readonly<{
  animalId: string;
  payment: AnimalDepositPaymentView | null;
}>;
