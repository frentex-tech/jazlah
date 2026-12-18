import type { CharitySacrifice } from '../domain/charity-sacrifice.type';
import { remainingShares } from '../domain/remaining-shares';
import type { CharitySacrificeResponseDto } from './dto/charity-sacrifice-response.dto';

/** A sacrifice with the shares on sale now; `proof` is empty until executing lands (CHR-API-1 PR B). */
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
    proof: [],
    createdAt: sacrifice.createdAt.toISOString(),
  };
}
