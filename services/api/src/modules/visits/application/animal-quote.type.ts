import type { Money } from '@common/money/money';
import type { PaymentMethodOption } from '@modules/checkout';
import type { DAY_UNAVAILABLE_REASONS } from '@modules/scheduling';
import type { PricedAnimalOrder } from './priced-animal-order.type';

/** What scheduling an animal would cost now (animals.md §4.3); nothing is held. */
export type AnimalQuote = Readonly<{
  agreedPrice: Money;
  packaging: Money;
  pricing: PricedAnimalOrder['pricing'];
  /** Whether the chosen day can be taken now. */
  isAvailable: boolean;
  /** The checkout days' reason when it can't; null when it can. */
  reason: (typeof DAY_UNAVAILABLE_REASONS)[number] | null;
  /** The methods for the total, as checkout lists a cart's. */
  paymentMethods: Readonly<{
    items: readonly PaymentMethodOption[];
    walletBalance: Money;
    total: Money;
  }>;
}>;
