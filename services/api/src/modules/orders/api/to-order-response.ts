import { PAYMENT_METHOD_NAMES, type PaymentAttempt } from '@modules/payments';
import { PRODUCT_PACKAGINGS } from '@modules/catalog';
import { allowedOrderTransitions } from '../domain/order-state-machine';
import type { OrderActorType } from '../domain/order-actor-type.type';
import type { OrderCookingRead } from '../domain/order-cooking-read.type';
import type { OrderCourier } from '../domain/order-courier.type';
import type { Order } from '../domain/order.type';
import type { OrderItem } from '../domain/order-item.type';
import { Money } from '@common/money/money';
import { orderSourceOf } from '../domain/order-source-of';
import { cashToCollectOf } from '../domain/cash-to-collect-of';
import { orderPaidParts } from '../domain/order-paid-parts';
import type { OrderResponseDto } from './dto/order-response.dto';
import type { OrderItemResponseDto } from './dto/order-item-response.dto';

/**
 * An order as the apps read it (`OrderResponseDto`), from what was saved when it was
 * placed. Sprint 3 holds no payment record (cash on delivery makes none), no
 * expiry and no refund, so those parts are empty; the moves a caller may make
 * (`allowedTransitions`) come with the state machine (ORD-API-2).
 */
export function toOrderResponse(
  order: Order,
  actorType: OrderActorType = 'customer',
  payment: Pick<PaymentAttempt, 'id' | 'method' | 'status'> | null = null,
  courier: OrderCourier | null = null,
  { cookingJob, hasJob }: OrderCookingRead = {
    cookingJob: null,
    hasJob: false,
  },
  /** An occasion order's captured payments (`ReadCardPaidUseCase`); ignored for every other order. */
  occasionCardPaid: Money = Money.zero(),
): OrderResponseDto {
  const paid = orderPaidParts(order, order.history, occasionCardPaid);
  return {
    id: order.id,
    slaughteredAt: order.slaughteredAt ?? null,
    freshness: null,
    number: order.number,
    status: order.status,
    orderType: order.orderType,
    fulfilment: order.fulfilment,
    fulfilmentDate: order.fulfilmentDate,
    vendor: {
      id: order.vendorId,
      name: order.vendor.name,
      phone: order.vendor.phone,
      location: order.vendor.location,
      city: order.vendor.city,
    },
    customer: {
      id: order.userId,
      name: order.customer.name,
      phone: order.customer.phone,
    },
    paymentMethod: toPaymentMethod(order.paymentMethod),
    totalHalalas: order.total.halalas,
    createdAt: order.createdAt,
    items: order.items.map(toItem),
    address: order.address,
    pickupPoint: order.pickupPoint,
    // An Adha pickup order's window is its slot's: the responders set it with `adha` (orderWindowOf).
    window: order.window,
    // Null here: OrderDetailResponder and checkout set it from the season (ReadOrderAdhaTermsUseCase).
    adha: null,
    subtotalHalalas: order.subtotal.halalas,
    discountHalalas: order.discount.halalas,
    pointsDiscountHalalas: order.pointsDiscount.halalas,
    deliveryFeeHalalas: order.deliveryFee.halalas,
    serviceFeeHalalas: order.serviceFee.halalas,
    occasionRequestId: order.occasionRequestId,
    source: orderSourceOf(order),
    reservedAnimalId: order.reservedAnimalId,
    depositHalalas: order.deposit.halalas,
    visitFeeCreditHalalas: order.visitFeeCredit.halalas,
    paidHalalas: paid.walletPaid.add(paid.cardOrCashPaid).halalas,
    cashToCollectHalalas: cashToCollectOf(order).halalas,
    vatHalalas: order.vat.halalas,
    couponCode: order.couponCode,
    notes: order.notes,
    // Only admins see it.
    internalNote: actorType === 'admin' ? order.internalNote : null,
    cancelReason: order.cancelReason,
    expiresAt: order.expiresAt,
    payment: {
      method: payment?.method ?? toPaymentMethod(order.paymentMethod),
      status: payment?.status ?? null,
      paymentId: payment?.id ?? null,
      walletHalalas: order.wallet.halalas,
      walletRestoredHalalas: order.walletRestored.halalas,
      walletPaidHalalas: paid.walletPaid.halalas,
      cardOrCashPaidHalalas: paid.cardOrCashPaid.halalas,
      walletGivenBackHalalas: paid.walletGivenBack.halalas,
      cardLast4: null,
    },
    refunds: [],
    // shortcut: only the admin detail reads what is refundable; other responses answer 0.
    refundableHalalas: 0,
    refundableCardHalalas: 0,
    history: order.history.map((entry) => ({
      from: entry.from,
      to: entry.to,
      actorType: entry.actorType,
      note: entry.note,
      at: entry.at,
    })),
    // shortcut: only the admin detail reads the timeline; other responses answer none.
    timeline: [],
    allowedTransitions: allowedOrderTransitions(
      order.status,
      order.fulfilment,
      actorType,
    ).filter(
      (status) =>
        (order.status !== 'new' ||
          status !== 'confirmed' ||
          order.paymentMethod === 'cod') &&
        // Only the kitchen marks a cooking order ready (D-4), whatever the flag.
        (status !== 'ready' || !hasJob),
    ),
    // False here: OrderDetailResponder sets it for admins and customers; the store never cancels this way.
    canCancel: false,
    // Only the customer detail answers it (OrderDetailResponder.customer, ReadCanComplainUseCase).
    canComplain: false,
    // Null unless the caller passes it: OrderDetailResponder does for every order detail
    // and action answer; placing an order and retrying its payment have none yet.
    courier,
    // Null unless the caller passes it: OrderDetailResponder does for every order detail,
    // checkout through OrderDetailResponder.cookingOf.
    cookingJob,
  };
}

function toItem(item: OrderItem): OrderItemResponseDto {
  return {
    id: item.id,
    productId: item.productId,
    name: item.names.name,
    imageUrl: item.imageUrl,
    size: item.names.size,
    cutting: item.names.cutting,
    packaging: toPackaging(item.packaging),
    exclusions: [...item.names.exclusions],
    cook: item.names.cook,
    notes: item.notes,
    quantity: item.quantity,
    unitPriceHalalas: item.unitPrice.halalas,
    totalHalalas: item.total.halalas,
  };
}

/** The payment method of the DTO's list; the domain's list is the same names (a mismatch fails here). */
function toPaymentMethod(
  method: Order['paymentMethod'],
): (typeof PAYMENT_METHOD_NAMES)[number] {
  return method;
}

function toPackaging(
  name: string | null,
): (typeof PRODUCT_PACKAGINGS)[number] | null {
  if (name === null) {
    return null;
  }
  const found = PRODUCT_PACKAGINGS.find((packaging) => packaging === name);
  if (found === undefined) {
    throw new RangeError(`Not a packaging: ${name}`);
  }
  return found;
}
