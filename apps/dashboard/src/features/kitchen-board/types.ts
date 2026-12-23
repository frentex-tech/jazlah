// The kitchen board's pure helpers (KIT-DSH-1, contract §5.8). Plain TS with relative imports: the unit test runs
// under plain node. The shapes come from the contract mirror only (swapped for the generated client later).
import { BOARD_COLUMNS, type BoardColumn, type JobStatus, type KitchenAction, type KitchenJob, type KitchenJobList } from '../kitchens/contract.tmp.ts';
import { addDays } from '../../lib/date.ts';
import { riyadhClock } from '../kitchens/time.ts';

export { BOARD_COLUMNS };
export type { BoardColumn, JobStatus, KitchenAction, KitchenJob, KitchenJobList };
export type { KitchenJobPage, KitchenMe } from '../kitchens/contract.tmp.ts';

/** The `counts` key of each column. */
export const COUNT_KEY: Record<BoardColumn, keyof KitchenJobList['counts']> = { new: 'new', cooking: 'cooking', ready: 'ready', handed_over: 'handedOver' };
/** The delivery pill per column, as in 131:79506 (handed over is info too). */
export const PILL: Record<BoardColumn, 'info' | 'warning' | 'success'> = { new: 'info', cooking: 'warning', ready: 'success', handed_over: 'info' };
/** The status pill of the details sheet. */
export const STATUS_PILL: Record<JobStatus, 'info' | 'warning' | 'success' | 'neutral' | 'danger'> = {
  unassigned: 'neutral', assigned: 'warning', meat_preparing: 'warning', meat_sent: 'warning', received: 'info',
  cooking: 'warning', ready: 'success', picked_up: 'info', cancelled: 'danger',
};

/** The board's range: today and the next six Riyadh days (the API's 7-day maximum), from `start`. */
export const rangeOf = (start: string) => ({ from: start, to: addDays(start, 6) });

/** The Riyadh calendar day of an instant. */
export const riyadhDay = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date(iso));

/** How a day reads next to a time: «اليوم», «غدًا», «أمس», else the weekday. */
export function dayWord(iso: string, today: string): 'today' | 'tomorrow' | 'yesterday' | 'other' {
  const day = riyadhDay(iso);
  return day === today ? 'today' : day === addDays(today, 1) ? 'tomorrow' : day === addDays(today, -1) ? 'yesterday' : 'other';
}

/** A Riyadh clock time: «12:30 ظهرًا» on the board (`long`), «9:52 ص» in the finished table. */
export const clock = (iso: string, locale: string, long: boolean) => riyadhClock(iso, locale, long);

/** The weekday of an instant in Riyadh. */
export const weekday = (iso: string, locale: string) =>
  new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', timeZone: 'Asia/Riyadh' }).format(new Date(iso));

/** The cards of each column, by `boardColumn` (never mapped here), sorted by `dueAt`. */
export function byColumn(items: KitchenJob[]): Record<BoardColumn, KitchenJob[]> {
  const cols = Object.fromEntries(BOARD_COLUMNS.map((c) => [c, [] as KitchenJob[]])) as Record<BoardColumn, KitchenJob[]>;
  for (const j of [...items].sort((a, b) => a.dueAt.localeCompare(b.dueAt))) if (j.boardColumn) cols[j.boardColumn].push(j);
  return cols;
}

/** The finished table's status (D-6): cancelled, on time (0), n minutes late, or nothing yet. */
export function lateOf(j: Pick<KitchenJob, 'status' | 'lateMinutes'>): { key: 'cancelled' | 'onTime' | 'late' | 'none'; count: number } {
  if (j.status === 'cancelled') return { key: 'cancelled', count: 0 };
  if (j.lateMinutes === null) return { key: 'none', count: 0 };
  return j.lateMinutes === 0 ? { key: 'onTime', count: 0 } : { key: 'late', count: j.lateMinutes };
}

/** The sheet's main button per status (§3); none before the meat leaves Jazlah. `request-courier` is the secondary retry. */
export const ACTION_OF: Partial<Record<JobStatus, KitchenAction>> = { meat_sent: 'start', received: 'cooking', cooking: 'ready', ready: 'request-courier' };

/** «مسار المهمة»: each step with its time, or null while pending. */
export const STEPS = ['assigned', 'meatSent', 'meatReceived', 'cooking', 'ready', 'pickedUp'] as const;
export function stepsOf(j: Pick<KitchenJob, 'timestamps'>): { key: (typeof STEPS)[number]; at: string | null }[] {
  const t = j.timestamps;
  const at = { assigned: t.assignedAt, meatSent: t.meatSentAt, meatReceived: t.meatReceivedAt, cooking: t.cookingAt, ready: t.readyAt, pickedUp: t.pickedUpAt };
  return STEPS.map((key) => ({ key, at: at[key] }));
}

/** «اللحم»: arrived at a time, on its way (with the driver when known), or still being prepared at Jazlah. */
export function meatOf(j: Pick<KitchenJob, 'status' | 'timestamps' | 'meatCourier'>): { key: 'arrived'; at: string } | { key: 'onTheWay'; name: string | null } | { key: 'preparing' } {
  if (j.timestamps.meatReceivedAt) return { key: 'arrived', at: j.timestamps.meatReceivedAt };
  return j.status === 'meat_sent' ? { key: 'onTheWay', name: j.meatCourier?.name ?? null } : { key: 'preparing' };
}

/** The card's dish line: the first item, and how many more items the job has. */
export function dishOf(j: Pick<KitchenJob, 'items'>, locale: string) {
  const first = j.items[0];
  return { dish: first ? first.dish.name[locale === 'en' ? 'en' : 'ar'] : '', count: first?.quantity ?? 0, more: Math.max(0, j.items.length - 1) };
}
