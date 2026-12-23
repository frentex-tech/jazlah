import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import type { OccasionCustomer } from '../domain/occasion-customer.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { AdminOccasionSummaryResponseDto } from './dto/admin-occasion-summary-response.dto';
import { toAdminOccasionSummaryText } from './to-admin-occasion-summary-text';

/** A row of the admin queue (contract §5.2). The city is the address's text in both languages. */
export function toAdminOccasionSummaryResponse(
  request: OccasionRequest,
  customer: OccasionCustomer | undefined,
): AdminOccasionSummaryResponseDto {
  const city = request.address?.city ?? null;
  return {
    id: request.id,
    number: formatOccasionNumber(request.number),
    status: request.status,
    reviewReason: request.reviewReason,
    type: request.type,
    customer: customer ?? { id: request.userId, name: null, phone: null },
    summary: toAdminOccasionSummaryText(request.lines),
    carcasses: countOccasionCarcasses(request.lines),
    eventDate: request.eventDate,
    fulfilment: request.fulfilment,
    city: city === null ? null : { ar: city, en: city },
    totalHalalas: (request.quoted ?? request.estimate).halalas,
    quoteExpiresAt: request.quoteExpiresAt?.toISOString() ?? null,
    balanceOverdue: false,
    orderNumber: null,
    createdAt: request.createdAt.toISOString(),
  };
}
