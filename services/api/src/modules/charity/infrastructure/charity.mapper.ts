import { Money } from '@common/money/money';
import type {
  CharityContribution as ContributionRow,
  CharitySacrifice as SacrificeRow,
  CharitySacrificeProof as ProofRow,
} from '@infra/database/generated/prisma/client';
import type { CharityContribution } from '../domain/charity-contribution.type';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';

/** Shares paid and held of one sacrifice. */
export type SacrificeShares = Readonly<{ paid: number; held: number }>;

/** A sacrifice row with its proofs, in position order. */
export type SacrificeWithProofs = SacrificeRow & {
  proofs: readonly Pick<ProofRow, 'kind' | 'url'>[];
};

export function toCharitySacrifice(
  row: SacrificeWithProofs,
  shares: SacrificeShares,
): CharitySacrifice {
  return {
    id: row.id,
    number: row.number,
    animal: row.animal,
    status: row.status,
    totalShares: row.totalShares,
    paidShares: shares.paid,
    takenShares: shares.paid + shares.held,
    pricePerShare: Money.of(row.priceHalalasPerShare),
    executedAt: row.executedAt,
    // A DATE column arrives as UTC midnight of that day.
    slaughteredAt: row.slaughteredAt?.toISOString().slice(0, 10) ?? null,
    distributionArea:
      row.distributionAreaAr === null || row.distributionAreaEn === null
        ? null
        : { ar: row.distributionAreaAr, en: row.distributionAreaEn },
    familiesServed: row.familiesServed,
    proof: row.proofs.map(({ kind, url }) => ({ kind, url })),
    createdAt: row.createdAt,
  };
}

export function toCharityContribution(
  row: ContributionRow,
): CharityContribution {
  return {
    id: row.id,
    userId: row.userId,
    sacrificeId: row.sacrificeId,
    shares: row.shares,
    amount: Money.of(Number(row.amountHalalas)),
    intention: row.intention,
    onBehalfOf: row.onBehalfOf,
    status: row.status,
    expiresAt: row.expiresAt,
    paidAt: row.paidAt,
    createdAt: row.createdAt,
  };
}
