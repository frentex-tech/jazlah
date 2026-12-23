import type { Money } from '@common/money/money';
import type { Order } from './order.type';

/** An Eid al-Adha order with what its refunds gave back (card and wallet), for the slaughter list. */
export type AdhaOrder = Order & Readonly<{ refunded: Money }>;
