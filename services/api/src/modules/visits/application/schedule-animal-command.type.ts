import type { PAYMENT_METHOD_NAMES } from '@modules/payments';
import type { QuoteAnimalOrderCommand } from './quote-animal-order-command.type';

/** The quote's choices plus how the order is paid (animals.md §4.3). */
export type ScheduleAnimalCommand = QuoteAnimalOrderCommand &
  Readonly<{
    idempotencyKey: string;
    paymentMethod: (typeof PAYMENT_METHOD_NAMES)[number];
    walletAmountHalalas: number;
    channel: 'app' | 'web';
    locale: 'ar' | 'en';
  }>;
