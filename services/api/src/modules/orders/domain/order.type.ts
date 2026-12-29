import type { Money } from '@common/money/money';
import type { FulfilmentMethod } from './fulfilment-method.type';
import type { OrderAddressSnapshot } from './order-address-snapshot.type';
import type { OrderHistoryEntry } from './order-history-entry.type';
import type { OrderItem } from './order-item.type';
import type { OrderPaymentMethod } from './order-payment-method.type';
import type { OrderPickupSnapshot } from './order-pickup-snapshot.type';
import type { OrderStatus } from './order-status.type';
import type { OrderType } from './order-type.type';
import type { OrderVendorSnapshot } from './order-vendor-snapshot.type';
import type { TimeWindow } from './time-window.type';

/** An order as saved: its lines, its place and money as they were when it was placed, and its history. */
export type Order = Readonly<{
  id: string;
  number: string;
  userId: string;
  customer: Readonly<{ name: string; phone: string }>;
  vendorId: string;
  vendor: OrderVendorSnapshot;
  commissionBasisPoints: number;
  status: OrderStatus;
  /** Recorded on the guarded move to preparing; null until supplied. */
  slaughteredAt: Date | null;
  /** The reserved animal it slaughters (animals.md); null for every other order. */
  reservedAnimalId: string | null;
  /** The animal's deposit, already paid and subtracted from the total; zero for every other order. */
  deposit: Money;
  /** The visit fee credited to the animal, subtracted from the total; zero for every other order. */
  visitFeeCredit: Money;
  expiresAt: Date | null;
  /** The saved address used at checkout; null for pickup or after its deletion. */
  savedAddressId: string | null;
  /** Null unless the order was rejected. */
  cancelReason: string | null;
  orderType: OrderType;
  fulfilment: FulfilmentMethod;
  fulfilmentDate: string;
  window: TimeWindow | null;
  /** The Eid al-Adha slot the order holds (`window` is the slot's); null for every other order. */
  adhaSlotId: string | null;
  /** The hours before its slot until which an Adha order may be cancelled, fixed when placed (QA ADH-F4); null for every other order, and for none saved. */
  adhaCancelHoursBefore?: number | null;
  address: OrderAddressSnapshot | null;
  pickupPoint: OrderPickupSnapshot | null;
  paymentMethod: OrderPaymentMethod;
  subtotal: Money;
  discount: Money;
  /** The loyalty points redeemed, as money (after the coupon); zero for none. */
  pointsDiscount: Money;
  /** The coupon applied, upper case; null for none. */
  couponCode: string | null;
  deliveryFee: Money;
  /** An occasion quote's services, in the total; zero for every other order. */
  serviceFee: Money;
  vat: Money;
  total: Money;
  /** Taken from the customer's wallet, over every payment attempt; zero for none. */
  wallet: Money;
  /** The part of `wallet` given back (the online part failed, or the unpaid order expired). */
  walletRestored: Money;
  /** The part of `walletRestored` given back after the order was paid (a reject or a return): a refund. */
  walletGivenBack: Money;
  carcasses: number;
  /** The occasion request it was made for; null for every other order. */
  occasionRequestId: string | null;
  /** The cash part of a card-paid order (an occasion balance in cash, `SetOrderCashPartUseCase`); zero for every other order. */
  codPart: Money;
  notes: string | null;
  /** The admin team's internal note; null when none. */
  internalNote: string | null;
  /** What can still be refunded of a cancelled or returned order (zero otherwise), as last synced; for lists, never to refund by. */
  refundPending: Money;
  items: readonly OrderItem[];
  history: readonly OrderHistoryEntry[];
  createdAt: Date;
}>;
