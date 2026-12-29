import type { Money } from '@common/money/money';
import type { FulfilmentMethod } from './fulfilment-method.type';
import type { NewOrderLine } from './new-order-line.type';
import type { OrderAddressSnapshot } from './order-address-snapshot.type';
import type { OrderPaymentMethod } from './order-payment-method.type';
import type { OrderPickupSnapshot } from './order-pickup-snapshot.type';
import type { OrderType } from './order-type.type';
import type { OrderVendorSnapshot } from './order-vendor-snapshot.type';
import type { TimeWindow } from './time-window.type';

/**
 * What `CreateOrderUseCase` needs to place an order, whatever its source (a cart now,
 * an occasion or an animal later): everything already checked (prices, day, capacity).
 * The money of the order is worked out from the lines, the delivery fee and the service fee (`priceOrder`).
 */
export type NewOrder = Readonly<{
  userId: string;
  customer: Readonly<{ name: string; phone: string }>;
  vendorId: string;
  vendor: OrderVendorSnapshot;
  /** The commission of the vendor now, in basis points. */
  commissionBasisPoints: number;
  orderType: OrderType;
  lines: readonly NewOrderLine[];
  fulfilment: FulfilmentMethod;
  /** The Riyadh day. */
  fulfilmentDate: string;
  /** The delivery window (an Adha order's slot window, for pickup too); null for pickup. */
  window: TimeWindow | null;
  /** The Eid al-Adha slot reserved for the order (#131); null for every other order. */
  adhaSlotId: string | null;
  /** The season's `cancelUntilHoursBefore` now, fixed on an Adha order (QA ADH-F4); left out or null for every other order. */
  adhaCancelHoursBefore?: number | null;
  /** The saved delivery address id; null for pickup. */
  savedAddressId: string | null;
  address: OrderAddressSnapshot | null;
  pickupPoint: OrderPickupSnapshot | null;
  deliveryFee: Money;
  /** The coupon's discount, already checked (CRT-API-3); zero for none. */
  discount: Money;
  /** The loyalty points redeemed, as money, checked by the caller; zero for none. */
  pointsDiscount: Money;
  /** The coupon applied, upper case; null for none. */
  couponCode: string | null;
  paymentMethod: OrderPaymentMethod;
  notes: string | null;
  /** Whole carcasses the order holds, as reserved against the day. */
  carcasses: number;
  /** The occasion quote's services, in the total (contract §6.1); zero (the default) for every other order. */
  serviceFee?: Money;
  /** The occasion request the order is made for; null (the default) for every other order. */
  occasionRequestId?: string | null;
  /** The reserved animal the order slaughters (animals.md §4.3); null (the default) for every other order. */
  reservedAnimalId?: string | null;
  /** The animal's deposit, already paid, subtracted from the total (D3); zero (the default) for every other order. */
  deposit?: Money;
  /** The animal's visit-fee credit, subtracted from the total (D3); zero (the default) for every other order. */
  visitFeeCredit?: Money;
  /**
   * `standard` (the default): an unpaid order expires after `PAYMENT_WINDOW_MS`. `none`: it
   * is stored with `expiresAt: null`, so no payment-timeout path cancels it (an occasion
   * order, cancelled only by its request's quote expiry; contract §6.1).
   */
  paymentWindow?: 'standard' | 'none';
}>;
