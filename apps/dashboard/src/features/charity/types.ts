// Sahm Al-Khair for the admin (the dashboard part of CHR-MOB-1, #180), as the generated client types them (CHR-API-1,
// #497). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export const SACRIFICE_STATUSES = ['open', 'full', 'executed'] as const satisfies readonly Schemas['CharitySacrificeStatus'][];
export type SacrificeStatus = Schemas['CharitySacrificeStatus'];
export const ANIMALS = ['camel', 'cow', 'sheep'] as const satisfies readonly Schemas['CharityAnimal'][];
export type Animal = Schemas['CharityAnimal'];

export type Sacrifice = Schemas['CharitySacrificeResponseDto'];
export type SacrificePage = Schemas['CharitySacrificePageResponseDto'];
export type NewSacrifice = Schemas['CreateCharitySacrificeDto'];
export type Contribution = Schemas['AdminCharityContributionResponseDto'];
export type ContributionPage = Schemas['AdminCharityContributionPageResponseDto'];
export type Report = Schemas['CharityReportResponseDto'];
export type CharitySettings = Schemas['CharitySettingsResponseDto'];

/** UpdateCharitySettingsDto's number bounds. */
export const SETTINGS = { nextTotalShares: [1, 100], nextPriceHalalasPerShare: [100, 10_000_000], maxSharesPerContribution: [1, 50] } as const;

/** The contract's bounds (CreateCharitySacrificeDto, ExecuteCharitySacrificeDto). */
export const SHARES = { min: 1, max: 100 } as const;
export const PRICE = { min: 100, max: 10_000_000 } as const;
export const PROOF_MAX = 10;
export const PROOF_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'] as const;
export const PROOF_BYTES = 30 * 1024 * 1024;

/** Shares bought so far. */
export const sold = (s: Pick<Sacrifice, 'totalShares' | 'remainingShares'>) => s.totalShares - s.remainingShares;

/** The Riyadh calendar month of a `YYYY-MM-DD` day, as the report's `from`/`to`. */
export function monthOf(day: string) {
  const [y, m] = day.split('-').map(Number) as [number, number];
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { from: `${day.slice(0, 7)}-01`, to: `${day.slice(0, 7)}-${String(last).padStart(2, '0')}` };
}

/** Why a new batch cannot be opened, by field; empty when it can. `price` is in halalas, null when unreadable. */
export function newBatchErrors(b: { shares: number | null; price: number | null }) {
  const e: Partial<Record<'shares' | 'price', 'required' | 'range'>> = {};
  if (b.shares === null) e.shares = 'required';
  else if (!Number.isInteger(b.shares) || b.shares < SHARES.min || b.shares > SHARES.max) e.shares = 'range';
  if (b.price === null) e.price = 'required';
  else if (b.price < PRICE.min || b.price > PRICE.max) e.price = 'range';
  return e;
}
