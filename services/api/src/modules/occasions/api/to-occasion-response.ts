import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import type { OccasionLinePrice } from '../domain/occasion-line-price.type';
import type { OccasionView } from '../application/occasion-view.type';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { allowedOccasionActions } from '../domain/occasion-request.state-machine';
import { occasionPaymentParts } from '../domain/occasion-payment-parts';
import { occasionPaymentState } from '../domain/occasion-payment-state';
import { priceOccasion } from '../domain/price-occasion';
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';
import type { OccasionResponseDto } from './dto/occasion-response.dto';
import { toOccasionCity } from './to-occasion-city';
import { toOccasionPickupPointResponse } from './to-occasion-pickup-point-response';
import { toOccasionBreakdownResponse } from './to-occasion-breakdown-response';
import { toOccasionLineResponse } from './to-occasion-line-response';
import { toOccasionSummary } from './to-occasion-summary';

/**
 * The customer's detail of a request (contract §5.3). The admin detail starts from it.
 * #121 has no order yet, so the money of #122 is what the request alone says: the payment
 * parts `locked`/`due` (`occasionPaymentParts`), what the order holds (`occasionPaymentState`:
 * nothing paid, refunded or due), `mada`/`card` while a first payment can be made, and 0 to
 * refund while the customer can cancel. `paidHalalas` is what the `paid` parts hold after
 * their refunds (0 in #121).
 */
export function toOccasionResponse(view: OccasionView): OccasionResponseDto {
  const { request, now } = view;
  const pricing = priceOccasion({
    lines: request.lines,
    services: request.services,
    delivery: request.delivery,
  });
  const total = request.quoted ?? request.estimate;
  const split =
    request.quoted === null || request.depositPct === null
      ? null
      : splitOccasionDeposit(request.quoted, request.depositPct);
  const allowedActions = allowedOccasionActions(request, 'customer', now);
  const firstPayable =
    allowedActions.includes('pay_deposit') ||
    allowedActions.includes('pay_full');
  const money = occasionPaymentState(request);
  const payments = occasionPaymentParts(request, now).map((part) => ({
    part: part.part,
    status: part.status,
    amountHalalas: part.amount.halalas,
    refundedHalalas: money.partRefunded.halalas,
    method: money.partMethod,
    paidAt: money.partPaidAt?.toISOString() ?? null,
    opensAt: money.partOpensAt?.toISOString() ?? null,
  }));
  const paid = Money.sum(
    payments
      .filter((part) => part.status === 'paid')
      .map((part) =>
        Money.of(part.amountHalalas).subtract(Money.of(part.refundedHalalas)),
      ),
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
        : { savedAddressId: request.savedAddressId, ...request.address },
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
    balanceOpensAt: money.balanceOpensAt?.toISOString() ?? null,
    balanceDueAt: money.balanceDueAt?.toISOString() ?? null,
    balanceMethod: money.balanceMethod,
    payments,
    paidHalalas: paid.halalas,
    balanceStatus:
      payments.find((part) => part.part === 'balance')?.status ?? null,
    paymentMethods: firstPayable ? ['mada', 'card'] : [],
    refunds: money.refunds,
    refundOnCancelHalalas: allowedActions.includes('cancel') ? 0 : null,
    allowedActions,
    orderId: request.orderId,
    orderNumber: money.orderNumber,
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
