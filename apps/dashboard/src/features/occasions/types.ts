// Occasion requests for the admin (#123 OCC-DSH-1), from docs/contracts/v11-part3/occasions.md. Type-only imports:
// the unit tests run under plain node.
import type { AdminOccasionJson, CountsJson, PageJson, RowJson, SettingsJson } from './backend.mock.ts';

// shortcut: types inferred from the contract JSON until #121 lands; then use Schemas['AdminOccasionResponseDto'] etc. and generate the client.
export type AdminOccasion = AdminOccasionJson;
export type OccasionRow = RowJson;
export type OccasionPage = PageJson;
export type OccasionCounts = CountsJson;
export type OccasionSettings = SettingsJson;

/** §3, in the table's order. */
export const STATUSES = ['needs_quote', 'quoted', 'accepted', 'deposit_paid', 'scheduled', 'fulfilled', 'cancelled', 'expired'] as const;
export type Status = (typeof STATUSES)[number];
export type AdminAction = 'quote' | 'reject';

/** §3 transitions an admin can use from each status: quote from needs_quote and expired, reject before any payment. */
export function adminActions(status: string): AdminAction[] {
  return [...(status === 'needs_quote' || status === 'expired' ? (['quote'] as const) : []), ...(['needs_quote', 'quoted', 'accepted', 'expired'].includes(status) ? (['reject'] as const) : [])];
}

/** §2: every queue endpoint answers this (404) while the `occasions` flag is off, also when it goes off mid-session. */
export const FEATURE_DISABLED = 'FEATURE_DISABLED';

/** The §5.2 quote body's bounds. */
export const QUOTE = { min: 0, max: 100_000_000, note: 500 } as const;
export const REASON = { min: 1, max: 500 } as const;

/** The §9 number bounds, in the form's order. */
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
