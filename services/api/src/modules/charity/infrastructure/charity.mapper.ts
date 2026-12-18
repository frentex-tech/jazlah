import { Money } from '@common/money/money';
import type {
  CharityContribution as ContributionRow,
  CharitySacrifice as SacrificeRow,
} from '@infra/database/generated/prisma/client';
import type { CharityContribution } from '../domain/charity-contribution.type';
import type { CharitySacrifice } from '../domain/charity-sacrifice.type';

/** Shares paid and held of one sacrifice. */
export type SacrificeShares = Readonly<{ paid: number; held: number }>;

export function toCharitySacrifice(
  row: SacrificeRow,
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
