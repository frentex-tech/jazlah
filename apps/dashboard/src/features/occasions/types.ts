// Occasion requests for the admin (#123 OCC-DSH-1), as the generated client types them (#121 OCC-API-1). Type-only
// imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type AdminOccasion = Schemas['AdminOccasionResponseDto'];
export type OccasionRow = Schemas['AdminOccasionSummaryResponseDto'];
export type OccasionPage = Schemas['AdminOccasionPageResponseDto'];
export type OccasionCounts = Schemas['AdminOccasionCountsResponseDto'];
export type OccasionSettings = Schemas['OccasionSettingsResponseDto'];
export type QuoteBody = Schemas['QuoteOccasionDto'];
export type RejectBody = Schemas['ReasonDto'];

/** §3, in the table's order. */
export const STATUSES = ['needs_quote', 'quoted', 'accepted', 'deposit_paid', 'scheduled', 'fulfilled', 'cancelled', 'expired'] as const satisfies readonly Schemas['OccasionRequestStatus'][];
export type Status = Schemas['OccasionRequestStatus'];
export type AdminAction = Schemas['OccasionAdminAction'];

/** §3 transitions an admin can use from each status: quote from needs_quote and expired, reject before any payment. */
export function adminActions(status: Status): AdminAction[] {
  return [...(status === 'needs_quote' || status === 'expired' ? (['quote'] as const) : []), ...(['needs_quote', 'quoted', 'accepted', 'expired'].includes(status) ? (['reject'] as const) : [])];
}

/** §2: every queue endpoint answers this (404) while the `occasions` flag is off, also when it goes off mid-session. */
export const FEATURE_DISABLED = 'FEATURE_DISABLED';

/** QuoteOccasionDto's bounds (and ReasonDto's), as the contract §5.2 gives them. */
export const QUOTE = { min: 0, max: 100_000_000, note: 500 } as const;
export const REASON = { min: 1, max: 500 } as const;

/** UpdateOccasionSettingsDto's number bounds (§9), in the form's order. */
export const SETTINGS = {
  depositPct: [1, 100],
  reviewThresholdCarcasses: [1, 100],
  reviewThresholdHalalas: [0, 100_000_000],
  balanceDueDaysBefore: [0, 30],
  quoteValidityHours: [1, 168],
  carcassesPerDay: [1, 1000],
} as const;
export const WINDOWS = { min: 1, max: 6 } as const;
export const PRODUCTS_MAX = 20;

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** Why the arrival windows can't be saved (§9: 1–6, `HH:mm`, start < end, no overlap), by index; null when they can. */
export function windowsError(windows: { start: string; end: string }[]): { index: number; error: 'time' | 'order' | 'overlap' } | { index: null; error: 'count' } | null {
  if (windows.length < WINDOWS.min || windows.length > WINDOWS.max) return { index: null, error: 'count' };
  for (const [i, w] of windows.entries()) {
    if (!HHMM.test(w.start) || !HHMM.test(w.end)) return { index: i, error: 'time' };
    if (w.start >= w.end) return { index: i, error: 'order' };
  }
  const sorted = windows.map((w, i) => ({ ...w, i })).sort((a, b) => a.start.localeCompare(b.start));
  for (let k = 1; k < sorted.length; k++) if (sorted[k]!.start < sorted[k - 1]!.end) return { index: sorted[k]!.i, error: 'overlap' };
  return null;
}

/**
 * #1068: a quote at or under the linked animal's deposit + credit answers 422 OCCASION_QUOTE_COVERED_BY_ANIMAL with
 * `details.prepaidHalalas`. Undefined for any other error; null when the details lack the amount (the text shows «—»).
 */
export function coveredByAnimal(e: { code: string; details?: unknown }): number | null | undefined {
  if (e.code !== 'OCCASION_QUOTE_COVERED_BY_ANIMAL') return undefined;
  const p = (e.details as { prepaidHalalas?: unknown } | null | undefined)?.prepaidHalalas;
  return typeof p === 'number' && Number.isInteger(p) && p >= 0 ? p : null;
}
