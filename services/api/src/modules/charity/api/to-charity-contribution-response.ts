import type { CharityContributionView } from '../application/charity-contribution-view.type';
import type { CharityContributionResponseDto } from './dto/charity-contribution-response.dto';
import { toCharitySacrificeResponse } from './to-charity-sacrifice-response';

/** A contribution as its customer sees it, with its sacrifice. */
export function toCharityContributionResponse({
  contribution,
  sacrifice,
  maxSharesPerContribution,
}: CharityContributionView): CharityContributionResponseDto {
  return {
    id: contribution.id,
    sacrifice: toCharitySacrificeResponse(sacrifice, maxSharesPerContribution),
    shares: contribution.shares,
    amountHalalas: contribution.amount.halalas,
    intention: contribution.intention,
    onBehalfOf: contribution.onBehalfOf,
    status: contribution.status,
    paidAt: contribution.paidAt?.toISOString() ?? null,
    expiresAt: contribution.expiresAt?.toISOString() ?? null,
    createdAt: contribution.createdAt.toISOString(),
  };
}
