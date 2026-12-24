// The kitchen board's pure helpers (KIT-DSH-1, contract §5.8). Plain TS with relative imports: the unit test runs
// under plain node. The shapes come from the generated client (#127).
import type { Schemas } from '../../api/client.ts';
import type { paths } from '../../api/schema';
import { addDays, riyadhToday } from '../../lib/date.ts';

export type JobStatus = Schemas['CookingJobStatus'];
export type BoardColumn = Schemas['KitchenBoardColumn'];
export type JobTimestamps = Schemas['CookingJobTimestampsResponseDto'];
export type KitchenJob = Schemas['KitchenJobResponseDto'];
export type KitchenJobList = Schemas['KitchenJobListResponseDto'];
export type KitchenJobPage = Schemas['KitchenJobPageResponseDto'];
export type KitchenMe = Schemas['KitchenMeResponseDto'];
/** The transitions: the last segment of each POST /v1/kitchen/jobs/{id}/<action> route (§5.8; no enum in the OpenAPI). */
export type KitchenAction = { [P in keyof paths]: P extends `/v1/kitchen/jobs/{id}/${infer A}` ? A : never }[keyof paths];

// The contract's enums at runtime (§3, §5.8), checked against the generated ones.
export const JOB_STATUSES = ['unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up', 'cancelled'] as const satisfies readonly JobStatus[];
export const BOARD_COLUMNS = ['new', 'cooking', 'ready', 'handed_over'] as const satisfies readonly BoardColumn[];
export const KITCHEN_ACTIONS = ['received', 'cooking', 'start', 'ready', 'request-courier'] as const satisfies readonly KitchenAction[];

/** The `counts` key of each column. */
export const COUNT_KEY: Record<BoardColumn, keyof KitchenJobList['counts']> = { new: 'new', cooking: 'cooking', ready: 'ready', handed_over: 'handedOver' };
/** The delivery pill per column, as in 131:79506 (handed over is info too). */
export const PILL: Record<BoardColumn, 'info' | 'warning' | 'success'> = { new: 'info', cooking: 'warning', ready: 'success', handed_over: 'info' };
/**
 * The badge tone of each §3.2 status, one map for the admin's «مهام الطبخ» rows and the kitchen's details sheet: the
 * admin frame's tones (253:97310), so a status reads the same colour on both panels; danger only for «بانتظار الإسناد»
 * (a job no kitchen holds), never for cancelled.
 */
export const STATUS_TONE: Record<JobStatus, 'info' | 'warning' | 'success' | 'neutral' | 'danger'> = {
  unassigned: 'danger', assigned: 'warning', meat_preparing: 'warning', meat_sent: 'info', received: 'info', cooking: 'info',
  ready: 'success', picked_up: 'neutral', cancelled: 'neutral',
};

/** The toast after each action and the sheet's main button label (`details.<key>`); `received` has neither. */
export const ACTION_KEY: Record<KitchenAction, 'start' | 'cooking' | 'ready' | 'requestCourier' | null> = { start: 'start', cooking: 'cooking', ready: 'ready', 'request-courier': 'requestCourier', received: null };

/** The board's range: today and the next six Riyadh days (the API's 7-day maximum), from `start`. */
export const rangeOf = (start: string) => ({ from: start, to: addDays(start, 6) });

/** How a day reads next to a time: «اليوم», «غدًا», «أمس», else the weekday. */
export function dayWord(iso: string, today: string): 'today' | 'tomorrow' | 'yesterday' | 'other' {
  const day = riyadhToday(new Date(iso));
  return day === today ? 'today' : day === addDays(today, 1) ? 'tomorrow' : day === addDays(today, -1) ? 'yesterday' : 'other';
}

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
