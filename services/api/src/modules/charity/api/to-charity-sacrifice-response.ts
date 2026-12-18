import type { CharitySacrifice } from '../domain/charity-sacrifice.type';
import { remainingShares } from '../domain/remaining-shares';
import type { CharitySacrificeResponseDto } from './dto/charity-sacrifice-response.dto';

/** A sacrifice with the shares on sale now, and what was recorded when it was executed. */
export function toCharitySacrificeResponse(
  sacrifice: CharitySacrifice,
  maxSharesPerContribution: number,
): CharitySacrificeResponseDto {
  return {
    id: sacrifice.id,
    number: sacrifice.number,
    animal: sacrifice.animal,
    status: sacrifice.status,
    totalShares: sacrifice.totalShares,
    remainingShares: remainingShares(sacrifice),
    maxSharesPerContribution,
    priceHalalasPerShare: sacrifice.pricePerShare.halalas,
    executedAt: sacrifice.executedAt?.toISOString() ?? null,
    slaughteredAt: sacrifice.slaughteredAt,
    distributionArea: sacrifice.distributionArea,
    familiesServed: sacrifice.familiesServed,
    proof: sacrifice.proof.map(({ kind, url }) => ({ kind, url })),
    createdAt: sacrifice.createdAt.toISOString(),
  };
}
