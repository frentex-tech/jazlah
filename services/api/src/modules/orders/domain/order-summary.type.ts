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
  /**
   * Whether the order has a CookingJob (a line with a cook dish, KIT-API-1).
   * shortcut: from the order type and the first lines (an Adha order's 4th+ cooked line is missed); #127 reads the job.
   */
  hasCookingJob: boolean;
  /** The first line's product image as ordered; null when it had none. */
  firstItemImageUrl: string | null;
  /** What can still be refunded of a cancelled or returned order (zero otherwise), as last synced. */
  refundPending: Money;
  createdAt: Date;
}>;
