import { PAYMENT_ATTEMPT_WINDOW_MS } from '@modules/orders';
import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import type { OccasionLinePrice } from '../domain/occasion-line-price.type';
import type { OccasionView } from '../application/occasion-view.type';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { allowedOccasionActions } from '../domain/occasion-request.state-machine';
import { isOccasionOrderCancellable } from '../domain/is-occasion-order-cancellable';
import { occasionPaymentParts } from '../domain/occasion-payment-parts';
import { priceOccasion } from '../domain/price-occasion';
import { refundOnCancel } from '../domain/refund-on-cancel';
import { occasionDueAmounts } from '../domain/occasion-due-amounts';
import { occasionPrepaid } from '../domain/occasion-prepaid';
import type { OccasionResponseDto } from './dto/occasion-response.dto';
import { toOccasionCity } from './to-occasion-city';
import { toOccasionPickupPointResponse } from './to-occasion-pickup-point-response';
import { toOccasionBreakdownResponse } from './to-occasion-breakdown-response';
import { toOccasionLineResponse } from './to-occasion-line-response';
import { toOccasionSummary } from './to-occasion-summary';

/**
 * The customer's detail of a request (contract §5.3). The admin detail starts from it.
 * The money is the order's (`view.order`, null before the first payment): the payment
 * parts (`occasionPaymentParts`), the order's refunds, `mada`/`card` for the next payable
 * part plus `cod` for a balance that may go to cash, and what a cancel would refund now
 * (`refundOnCancel`; null when the customer can't cancel). `paidHalalas` is what the
 * `paid` parts hold after their refunds. A linked animal's deposit and credit
 * (`linkedAnimal`) come off the deposit first, then the balance (`occasionDueAmounts`):
 * the parts and the due amounts are what the customer still pays; with nothing left of the
 * deposit, `pay_deposit` is left out (the first payment is `pay_full`, for the rest).
 */
export function toOccasionResponse(view: OccasionView): OccasionResponseDto {
  const { request, now } = view;
  const pricing = priceOccasion({
    lines: request.lines,
    services: request.services,
    delivery: request.delivery,
  });
  const total = request.quoted ?? request.estimate;
  const { order, linkedAnimal } = view;
  const prepaid = occasionPrepaid(linkedAnimal);
  const split =
    request.quoted === null || request.depositPct === null
      ? null
      : occasionDueAmounts(request.quoted, request.depositPct, prepaid);
  const noDeposit = split !== null && split.depositDue.halalas === 0;
  const allowedActions = allowedOccasionActions(request, 'customer', now, {
    orderCancellable: isOccasionOrderCancellable(order),
    codBalance: view.codBalance,
  }).filter((action) => !(noDeposit && action === 'pay_deposit'));
  const payable =
    allowedActions.includes('pay_deposit') ||
    allowedActions.includes('pay_full') ||
    allowedActions.includes('pay_balance');
  const parts = occasionPaymentParts(
    request,
    order,
    now,
    PAYMENT_ATTEMPT_WINDOW_MS,
    prepaid,
  );
  const payments = parts.map((part) => ({
    part: part.part,
    status: part.status,
    amountHalalas: part.amount.halalas,
    refundedHalalas: part.refunded.halalas,
    method: part.method,
    paidAt: part.paidAt?.toISOString() ?? null,
    opensAt: part.opensAt?.toISOString() ?? null,
  }));
  const paid = Money.sum(
    parts
      .filter((part) => part.status === 'paid')
      .map((part) => part.amount.subtract(part.refunded)),
  );
  return {
    id: request.id,
    number: formatOccasionNumber(request.number),
    status: request.status,
    type: request.type,
    summary: toOccasionSummary(request.lines),
    hostName: request.hostName,
    guestCount: request.guestCount,
    carcasses: countOccasionCarcasses(request.lines),
    eventDate: request.eventDate,
    window: request.window,
    fulfilment: request.fulfilment,
    address:
      request.address === null
        ? null
        : {
            savedAddressId: request.savedAddressId,
            label: request.address.label,
            city: request.address.city,
            district: request.address.district,
            text: request.address.text,
            latitude: request.address.latitude,
            longitude: request.address.longitude,
          },
    city: toOccasionCity(request, view.pickupPoint),
    pickupPoint: toOccasionPickupPointResponse(view.pickupPoint),
    locationNote: request.locationNote,
    notes: request.notes,
    lines: request.lines.map((line, index) =>
      toOccasionLineResponse(line, line.id, priceAt(pricing.lines, index)),
    ),
    breakdown: toOccasionBreakdownResponse(pricing.breakdown),
    estimateHalalas: request.estimate.halalas,
    quotedHalalas: request.quoted?.halalas ?? null,
    totalHalalas: total.halalas,
    vatHalalas: total.multiplyByFraction(
      VAT_IN_GROSS.numerator,
      VAT_IN_GROSS.denominator,
    ).halalas,
    reviewReason: request.reviewReason,
    changeRequestNote: request.changeRequestNote,
    quote:
      request.quoted === null ||
      request.quotedAt === null ||
      request.quoteExpiresAt === null
        ? null
        : {
            carcassUnitHalalas: request.carcassUnit?.halalas ?? null,
            servicesHalalas: request.services.halalas,
            deliveryHalalas: request.delivery.halalas,
            note: request.quoteNote,
            quotedAt: request.quotedAt.toISOString(),
            expiresAt: request.quoteExpiresAt.toISOString(),
          },
    quoteExpiresAt: request.quoteExpiresAt?.toISOString() ?? null,
    depositPct: request.depositPct,
    depositHalalas: split?.deposit.halalas ?? null,
    balanceHalalas: split?.balance.halalas ?? null,
    linkedAnimal:
      linkedAnimal === null
        ? null
        : {
            id: linkedAnimal.id,
            number: linkedAnimal.number,
            product: {
              id: linkedAnimal.product.id,
              nameAr: linkedAnimal.product.name.ar,
              nameEn: linkedAnimal.product.name.en,
            },
            size: {
              id: linkedAnimal.size.id,
              nameAr: linkedAnimal.size.name.ar,
              nameEn: linkedAnimal.size.name.en,
            },
            tagNumber: linkedAnimal.tagNumber,
            agreedPriceHalalas: linkedAnimal.agreedPrice.halalas,
            depositHalalas: linkedAnimal.deposit.halalas,
            visitFeeCreditHalalas: linkedAnimal.visitFeeCredit.halalas,
            prepaidHalalas: prepaid.halalas,
          },
    prepaidHalalas: prepaid.halalas,
    depositDueHalalas: split?.depositDue.halalas ?? null,
    balanceDueHalalas: split?.balanceDue.halalas ?? null,
    balanceOpensAt: request.depositPaidAt?.toISOString() ?? null,
    // A cancelled request owes nothing (QA N-3).
    balanceDueAt:
      request.status === 'cancelled'
        ? null
        : (request.balanceDueAt?.toISOString() ?? null),
    balanceMethod: request.balanceMethod,
    payments,
    paidHalalas: paid.halalas,
    balanceStatus:
      payments.find((part) => part.part === 'balance')?.status ?? null,
    paymentMethods: [
      ...(payable ? (['mada', 'card'] as const) : []),
      ...(allowedActions.includes('choose_cod_balance')
        ? (['cod'] as const)
        : []),
    ],
    refunds: (order?.refunds ?? []).map((refund) => ({
      id: refund.id,
      amountHalalas: refund.amount.halalas,
      destination: refund.destination,
      status: refund.status,
      createdAt: refund.createdAt.toISOString(),
    })),
    refundOnCancelHalalas: allowedActions.includes('cancel')
      ? refundOnCancel(order).halalas
      : null,
    allowedActions,
    orderId: request.orderId,
    orderNumber: order?.number ?? null,
    cancelledBy: request.cancelledBy,
    cancelReason: request.cancelReason,
    timeline: request.events.map((event) => ({
      kind: event.kind,
      at: event.createdAt.toISOString(),
      actor: {
        type: event.actorType,
        name:
          event.actorId === null
            ? null
            : (view.actorNames.get(event.actorId) ?? null),
      },
      note: event.note,
    })),
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}

/** The price of the line at `index`: `priceOccasion` prices every line, in order. */
function priceAt(
  prices: readonly OccasionLinePrice[],
  index: number,
): OccasionLinePrice {
  const price = prices[index];
  if (price === undefined) throw new RangeError(`No price for line ${index}`);
  return price;
}
