// «مهام الطبخ» for the admin (KIT-DSH-1 #128): the kitchens contract's cooking jobs (§3, §5.7). Type-only imports: the
// unit tests run under plain node.
import type { CookingSummary, JobItem, JobStatus } from '../kitchens/contract.tmp.ts';
import { riyadhToday } from '../../lib/date.ts';
import { toE164 } from '../../lib/phone.ts';
import { riyadhClock } from '../kitchens/time.ts';

export type { AdminCookingJob, AdminCookingJobPage, Candidate, CandidateList, CookingSummary, JobStatus, MeatSentBody } from '../kitchens/contract.tmp.ts';

export type KpiKey = keyof CookingSummary['kpis'];
type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand';

/** The four figures, in the frame's order and colours (§3.2 Admin KPI groups). */
export const KPI_ORDER: readonly { key: KpiKey; tone: Tone }[] = [
  { key: 'unassigned', tone: 'danger' },
  { key: 'meatPreparing', tone: 'warning' },
  { key: 'atKitchen', tone: 'info' },
  { key: 'readyForPickup', tone: 'success' },
];

/** The KPI group of each status (§3.2); picked-up and cancelled jobs count in none. */
export const KPI_GROUP: Record<JobStatus, KpiKey | null> = {
  unassigned: 'unassigned', assigned: 'meatPreparing', meat_preparing: 'meatPreparing',
  meat_sent: 'atKitchen', received: 'atKitchen', cooking: 'atKitchen', ready: 'readyForPickup', picked_up: null, cancelled: null,
};

/** The status badge's tone, as the frame's rows (the statuses it does not show follow their KPI group). */
export const STATUS_BADGE: Record<JobStatus, Tone> = {
  unassigned: 'danger', assigned: 'warning', meat_preparing: 'warning', meat_sent: 'info', received: 'info', cooking: 'info',
  ready: 'success', picked_up: 'neutral', cancelled: 'neutral',
};

/** The row's actions: assign while unassigned; reassign (and «تم إرسال اللحم» once the meat is being prepared) until the meat leaves; then the order. */
export function rowActions(status: JobStatus): ('assign' | 'reassign' | 'meatSent' | 'view')[] {
  if (status === 'unassigned') return ['assign'];
  if (status === 'assigned') return ['reassign'];
  if (status === 'meat_preparing') return ['reassign', 'meatSent'];
  return ['view'];
}

/** The dish cell: the first dish, and how many more dishes the job holds. */
export const itemSummary = (items: JobItem[], lang: 'ar' | 'en') => ({ name: items[0]?.dish.name[lang] ?? '', more: Math.max(0, items.length - 1) });

/** Whether an instant falls on `today` or the day after, in Riyadh. */
export function dueDay(iso: string, today: string): 'today' | 'tomorrow' | 'other' {
  const d = riyadhToday(new Date(iso));
  return d === today ? 'today' : d === new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10) ? 'tomorrow' : 'other';
}

/** The time as in the frame, Riyadh time: «12:30 ظهرًا», «9:00 صباحًا» / «12:30 PM». */
export const clockOf = (iso: string, locale: string) => riyadhClock(iso, locale);

/** «تم إرسال اللحم»: the driver's name 2–80 characters and a Saudi mobile (§5.7). */
export const COURIER_NAME = { min: 2, max: 80 } as const;
export function meatSentErrors(name: string, phone: string) {
  const n = name.trim().length;
  return { name: n < COURIER_NAME.min || n > COURIER_NAME.max, phone: !toE164(phone) };
}
