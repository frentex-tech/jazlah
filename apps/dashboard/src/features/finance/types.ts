// Finance (FIN-DSH-1, #118): the admin's balances, payouts, ledgers and reports, and the store's earnings and payouts, as
// the generated client types them (FIN-API-2, the contract #583). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export type Summary = Schemas['FinanceSummaryResponseDto'];
export type Balance = Schemas['VendorBalanceResponseDto'];
export type BalancePage = Schemas['VendorBalancePageResponseDto'];
export type Entry = Schemas['LedgerEntryResponseDto'];
export type EntryPage = Schemas['LedgerEntryPageResponseDto'];
export type Payout = Schemas['PayoutResponseDto'];
export type PayoutPage = Schemas['PayoutPageResponseDto'];
export type MarkPaid = Schemas['MarkPayoutPaidDto'];
export type Earnings = Schemas['VendorEarningsResponseDto'];
export type SalesReport = Schemas['SalesReportResponseDto'];
export type VatReport = Schemas['VatReportResponseDto'];
export type CodReport = Schemas['CodReportResponseDto'];
export type FinanceSettings = Schemas['FinanceSettingsResponseDto'];
export type UpdateFinanceSettings = Schemas['UpdateFinanceSettingsDto'];

/** Converts a non-negative SAR string (up to 2 decimals) to integer halalas, or null if invalid. */
export function sarToHalalas(sar: string): number | null {
  const trimmed = sar.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(trimmed)) return null;
  const value = Math.round(Number(trimmed) * 100);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

/** Formats integer halalas as a plain SAR input string (e.g. `10000` -> `"100.00"`). */
export const halalasToSar = (halalas: number): string => (halalas / 100).toFixed(2);

export const PAYOUT_STATUSES = ['scheduled', 'paid', 'on_hold'] as const satisfies readonly Payout['status'][];
export const BALANCE_STATUSES = ['ready', 'on_hold', 'nothing_due'] as const satisfies readonly Balance['status'][];
export const REPORTS = ['sales', 'commission', 'vat', 'cod'] as const;
export type Report = (typeof REPORTS)[number];
export type Range = { from: string; to: string };

/** The vendor's period chips (73): this month (the default), the last 7 days, last month. */
export const PERIODS = ['month', 'week', 'lastMonth'] as const;
export type Period = (typeof PERIODS)[number];

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The Riyadh days of a period, both ends included, for `today` (`YYYY-MM-DD`). */
export function rangeOf(period: Period, today: string): Range {
  const [y, m] = today.split('-').map(Number) as [number, number];
  if (period === 'week') return { from: day(Date.parse(`${today}T00:00:00Z`) - 6 * 86_400_000), to: today };
  if (period === 'month') return { from: `${today.slice(0, 7)}-01`, to: today };
  return { from: day(Date.UTC(y, m - 2, 1)), to: day(Date.UTC(y, m - 1, 0)) };
}

/** The change against the previous period in whole percent, or null when that had nothing (never «0%»). */
export const changeOf = (now: number, before: number) => (before === 0 ? null : Math.round(((now - before) / Math.abs(before)) * 100));

/**
 * The badge of a ledger line (73): a sale «مكتمل» once a paid payout covers it, else «قيد التسوية»; a refund «استرداد»
 * («استرداد شكوى» when it refers to a complaint `C-…`); a payout «تحويل»; an adjustment «تسوية».
 */
export function entryBadge(e: Pick<Entry, 'kind' | 'settled' | 'reference'>): { type: 'success' | 'warning' | 'danger' | 'info' | 'neutral'; key: string } {
  if (e.kind === 'sale') return e.settled ? { type: 'success', key: 'settled' } : { type: 'warning', key: 'pending' };
  if (e.kind === 'refund') return { type: 'danger', key: e.reference?.startsWith('C-') ? 'complaintRefund' : 'refund' };
  return e.kind === 'payout' ? { type: 'info', key: 'payout' } : { type: 'neutral', key: 'adjustment' };
}

/** What the first column of a ledger line shows: the order number, else the payout or complaint it refers to. */
export const entryRef = (e: Pick<Entry, 'orderNumber' | 'reference'>) => (e.orderNumber ? `#${e.orderNumber}` : e.reference ? `#${e.reference}` : '—');

/** Rows as a CSV (UTF-8 with BOM, so Excel reads the Arabic). */
export const csvOf = (rows: (string | number | null)[][]) => '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');

/** Halalas as the plain SAR number of a CSV («-76.80»). */
export const csvMoney = (h: number) => (h / 100).toFixed(2);

const dm = (locale: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { ...o, timeZone: 'UTC' });
/** A payout's week as 73 writes it: «3 – 9 نوفمبر», or «27 أكتوبر – 2 نوفمبر» across two months. */
export function periodOf(start: string, end: string, locale: string) {
  const [a, b] = [new Date(`${start}T00:00:00Z`), new Date(`${end}T00:00:00Z`)];
  const full = dm(locale, { day: 'numeric', month: 'long' });
  return a.getUTCMonth() === b.getUTCMonth() ? `${a.getUTCDate()} – ${full.format(b)}` : `${full.format(a)} – ${full.format(b)}`;
}
/** A Riyadh day with its weekday: «الخميس 12 نوفمبر 2026». */
export const weekdayOf = (day: string, locale: string) => dm(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${day}T00:00:00Z`)).replace('،', '');
