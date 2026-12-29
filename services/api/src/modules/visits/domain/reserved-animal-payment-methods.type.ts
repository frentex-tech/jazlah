import type { Money } from '@common/money/money';
import type { AnimalDepositMethod } from './animal-deposit-method.type';

/** The deposit's methods (animals.md §3.1 `paymentMethods`, B3), in the checkout list's terms. */
export type ReservedAnimalPaymentMethods = Readonly<{
  items: readonly Readonly<{
    method: AnimalDepositMethod;
    isAvailable: boolean;
    reason: 'INSUFFICIENT_BALANCE' | null;
  }>[];
  walletBalance: Money;
  /** The deposit. */
  total: Money;
}>;
