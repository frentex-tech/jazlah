import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { AnimalProduct } from '../domain/animal-product.type';
import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { ReservedAnimalCustomer } from '../domain/reserved-animal-customer.type';
import type { ReservedAnimalCustomerAction } from '../domain/reserved-animal-customer-action.type';
import type { ReservedAnimalOrder } from '../domain/reserved-animal-order.type';
import type { ReservedAnimalPayment } from '../domain/reserved-animal-payment.type';
import type { ReservedAnimalPaymentMethods } from '../domain/reserved-animal-payment-methods.type';
import type { ReservedAnimalVendor } from '../domain/reserved-animal-vendor.type';

/** An animal as its customer's or vendor's views show it (`ReservedAnimalViewLoader`, animals.md §3). */
export type ReservedAnimalView = Readonly<{
  animal: ReservedAnimal;
  vendor: ReservedAnimalVendor;
  product: AnimalProduct;
  size: Readonly<{ id: string; name: LocalizedText }>;
  /** Null without a photo, or while the file is not ready. */
  photo: Readonly<{ id: string; url: string }> | null;
  /** The captured deposit payment, else the latest attempt; null before any (and for a wallet deposit). */
  depositPayment: ReservedAnimalPayment | null;
  /** The current schedule order; null unless scheduled. */
  order: ReservedAnimalOrder | null;
  /** The customer's view only, while `reserved`; else null. */
  paymentMethods: ReservedAnimalPaymentMethods | null;
  /** The customer's `allowedActions`; empty in the vendor's view. */
  allowedActions: readonly ReservedAnimalCustomerAction[];
  /** The vendor's view only; null in the customer's. */
  customer: ReservedAnimalCustomer | null;
}>;
