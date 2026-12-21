import type { Money } from '@common/money/money';
import type { OrderSummary } from './order-summary.type';

/** An order as the admin's CSV export reads it (QA M-13): its list row and its money. */
export type OrderExportRow = OrderSummary &
  Readonly<{
    subtotal: Money;
    /** The coupon's discount. */
    discount: Money;
    pointsDiscount: Money;
    deliveryFee: Money;
    vat: Money;
    /** Taken from the wallet and kept: what was taken less what was given back (QA M-11). */
    walletPaid: Money;
  }>;
