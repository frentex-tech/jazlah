import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { allowedOccasionActions } from '../domain/occasion-request.state-machine';
import { occasionPaymentParts } from '../domain/occasion-payment-parts';
import { priceOccasion } from '../domain/price-occasion';
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';
import type { AdminOccasionView } from '../application/admin-occasion-view.type';
import type { AdminOccasionResponseDto } from './dto/admin-occasion-response.dto';
import { toAdminOccasionSummaryText } from './to-admin-occasion-summary-text';

/**
 * The admin detail (contract §5.2): the customer detail's fields but `refundOnCancelHalalas`
 * and `paymentMethods`, plus the customer, `quote.quotedBy` and the admin actions. Before
 * #122 there is no order: no refunds, no balance dates, the payment parts computed.
 */
export function toAdminOccasionResponse(
  view: AdminOccasionView,
): AdminOccasionResponseDto {
  const { request, now, actorNames } = view;
  const pricing = priceOccasion(request);
  const split =
    request.quoted === null || request.depositPct === null
      ? null
      : splitOccasionDeposit(request.quoted, request.depositPct);
  const { address } = request;
  return {
    id: request.id,
    number: formatOccasionNumber(request.number),
    status: request.status,
    type: request.type,
    customer: view.customer,
    summary: toAdminOccasionSummaryText(request.lines),
    hostName: request.hostName,
    guestCount: request.guestCount,
    carcasses: countOccasionCarcasses(request.lines),
    eventDate: request.eventDate,
    window: request.window,
    fulfilment: request.fulfilment,
    address:
      address === null
        ? null
        : { savedAddressId: request.savedAddressId, ...address },
    pickupPoint: view.pickupPoint,
    locationNote: request.locationNote,
    notes: request.notes,
    lines: request.lines.map((line, index) => {
      const price = pricing.lines[index];
      const { names } = line;
      return {
        id: line.id,
        productId: line.productId,
        name: names.name,
        imageUrl: names.imageUrl,
        size: names.size,
        cutting: names.cutting,
        packaging: line.packaging,
        exclusions: [...names.exclusions],
        cookDish: names.cookDish,
        quantity: line.quantity,
        estimateUnitPriceHalalas: line.estimateUnit.halalas,
        unitPriceHalalas: line.unit.halalas,
        cookExtraHalalas: price?.cook.halalas ?? 0,
        totalHalalas:
          price === undefined ? 0 : price.line.add(price.cook).halalas,
      };
    }),
    breakdown: pricing.breakdown.map((entry) => ({
      kind: entry.kind,
      label: entry.label,
      amountHalalas: entry.amount.halalas,
    })),
    estimateHalalas: request.estimate.halalas,
    quotedHalalas: request.quoted?.halalas ?? null,
    totalHalalas: pricing.total.halalas,
    vatHalalas: pricing.vat.halalas,
    reviewReason: request.reviewReason,
    changeRequestNote: request.changeRequestNote,
    quote:
      request.quotedAt === null || request.quoteExpiresAt === null
        ? null
        : {
            carcassUnitHalalas: request.carcassUnit?.halalas ?? null,
            servicesHalalas: request.services.halalas,
            deliveryHalalas: request.delivery.halalas,
            note: request.quoteNote,
            quotedAt: request.quotedAt.toISOString(),
            expiresAt: request.quoteExpiresAt.toISOString(),
            quotedBy:
              request.quotedById === null
                ? null
                : {
                    id: request.quotedById,
                    name: actorNames.get(request.quotedById) ?? null,
                  },
          },
    quoteExpiresAt: request.quoteExpiresAt?.toISOString() ?? null,
    depositPct: request.depositPct,
    depositHalalas: split?.deposit.halalas ?? null,
    balanceHalalas: split?.balance.halalas ?? null,
    balanceOpensAt: null,
    balanceDueAt: null,
    balanceMethod: null,
    payments: occasionPaymentParts(request, now).map((part) => ({
      part: part.part,
      status: part.status,
      amountHalalas: part.amount.halalas,
      refundedHalalas: 0,
      method: null,
      paidAt: null,
      opensAt: null,
    })),
    refunds: [],
    allowedActions: allowedOccasionActions(request, 'admin', now),
    orderId: request.orderId,
    orderNumber: null,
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
            : (actorNames.get(event.actorId) ?? null),
      },
      note: event.note,
    })),
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
  };
}
