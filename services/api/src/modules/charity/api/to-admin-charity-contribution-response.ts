import type { CharityContribution } from '../domain/charity-contribution.type';
import type { AdminCharityContributionResponseDto } from './dto/admin-charity-contribution-response.dto';

/** A contribution as admins see it, with its customer's name. */
export function toAdminCharityContributionResponse(
  contribution: CharityContribution,
  customerName: string | null,
): AdminCharityContributionResponseDto {
  return {
    id: contribution.id,
    customerId: contribution.userId,
    customerName,
    shares: contribution.shares,
    amountHalalas: contribution.amount.halalas,
    intention: contribution.intention,
    onBehalfOf: contribution.onBehalfOf,
    status: contribution.status,
    paidAt: contribution.paidAt?.toISOString() ?? null,
    createdAt: contribution.createdAt.toISOString(),
  };
}
