import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { FulfilmentMethod } from './fulfilment-method.type';
import type { OrderPaymentMethod } from './order-payment-method.type';
import type { OrderStatus } from './order-status.type';
import type { OrderType } from './order-type.type';
import type { OrderVendorSnapshot } from './order-vendor-snapshot.type';

/** An order as a list row: no history and only a glimpse of the lines; the store and lines as they were when the order was placed. */
export type OrderSummary = Readonly<{
  id: string;
  number: string;
  userId: string;
  customer: Readonly<{ name: string; phone: string }>;
  vendorId: string;
  vendor: OrderVendorSnapshot;
  status: OrderStatus;
  orderType: OrderType;
  fulfilment: FulfilmentMethod;
  fulfilmentDate: string;
  paymentMethod: OrderPaymentMethod;
  total: Money;
  /** The number of lines (not the sum of quantities). */
  itemCount: number;
  /** The names of the first lines, in order, at most `ORDER_SUMMARY_ITEM_NAMES`. */
  itemNames: readonly LocalizedText[];
  /** Whether the order has a cooking job (KIT-API-2): made on confirmation for an order with a cooked line. */
  hasCookingJob: boolean;
  /** The occasion request it was made for; null for every other order. */
  occasionRequestId: string | null;
  /** The reserved animal it slaughters; null for every other order. */
  reservedAnimalId: string | null;
  /** The animal's deposit subtracted from the total; zero for every other order. */
  deposit: Money;
  /** The visit fee credited to the animal; zero for every other order. */
  visitFeeCredit: Money;
  /** The first line's product image as ordered; null when it had none. */
  firstItemImageUrl: string | null;
  /** What can still be refunded of a cancelled or returned order (zero otherwise), as last synced. */
  refundPending: Money;
  createdAt: Date;
}>;
