import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { AdminOccasionSummaryResponseDto } from './dto/admin-occasion-summary-response.dto';
import { toOccasionCity } from './to-occasion-city';
import { toOccasionSummary } from './to-occasion-summary';

/**
 * A row of the admin queue (contract §5.2); `pickupPoint` gives a pickup row its city.
 * `balanceOverdue` while the balance is still due after the balance-due job marked it.
 */
export function toAdminOccasionSummaryResponse(
  request: OccasionRequest,
  customer: OccasionCustomer | undefined,
  pickupPoint: OccasionPickupPoint | null,
  orderNumber: string | null,
): AdminOccasionSummaryResponseDto {
  return {
    id: request.id,
    number: formatOccasionNumber(request.number),
    status: request.status,
    reviewReason: request.reviewReason,
    type: request.type,
    customer: customer ?? { id: request.userId, name: null, phone: null },
    summary: toOccasionSummary(request.lines),
    carcasses: countOccasionCarcasses(request.lines),
    eventDate: request.eventDate,
    fulfilment: request.fulfilment,
    city: toOccasionCity(request, pickupPoint),
    totalHalalas: (request.quoted ?? request.estimate).halalas,
    quoteExpiresAt: request.quoteExpiresAt?.toISOString() ?? null,
    balanceOverdue:
      request.status === 'deposit_paid' && request.balanceOverdueAt !== null,
    orderNumber,
    createdAt: request.createdAt.toISOString(),
  };
}
