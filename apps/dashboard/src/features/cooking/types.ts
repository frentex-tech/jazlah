// «مهام الطبخ» for the admin (KIT-DSH-1 #128): the kitchens contract's cooking jobs (§3, §5.7), from the generated
// client (#127). Type-only imports: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';
import { addDays, riyadhToday } from '../../lib/date.ts';
import { toE164 } from '../../lib/phone.ts';

export type JobStatus = Schemas['CookingJobStatus'];
export type JobItem = Schemas['CookingJobItemResponseDto'];
export type AdminCookingJob = Schemas['AdminCookingJobResponseDto'];
export type AdminCookingJobPage = Schemas['AdminCookingJobPageResponseDto'];
export type CookingSummary = Schemas['CookingJobsSummaryResponseDto'];
export type Candidate = Schemas['CookingJobCandidateResponseDto'];
export type CandidateList = Schemas['CookingJobCandidateListResponseDto'];
export type MeatSentBody = Schemas['MarkMeatSentDto'];
export type OrderCookingJob = Schemas['OrderCookingJobResponseDto'];
/**
 * shortcut: `slotId` (an Adha job's slot, #131) is in the API team's next push, not in #851's DTO; drop the `&` and wire
 * the Adha path to the API only after RescheduleCookingJobDto has slotId.
 */
export type RescheduleBody = Schemas['RescheduleCookingJobDto'] & { slotId?: string };
/**
 * The days a job may move to (GET /v1/admin/cooking-jobs/{id}/reschedule-days, approved, not in the openapi yet): Adha
 * days carry `slots`; a day no kitchen can take is FULL. shortcut: a guess that it reuses the orders' DTO; retype from
 * the route's own response once it is published.
 */
export type RescheduleDayList = Schemas['RescheduleDayListResponseDto'];
type OrderType = Schemas['OrderType'];

/** The admin/vendor job of an order (§5.6 `cookingJob.job`); null without a job or with the flag off. The one place that reads it. */
export const adminJobOf = (o: { cookingJob?: OrderCookingJob | null } | null): AdminCookingJob | null => o?.cookingJob?.job ?? null;

export type KpiKey = keyof CookingSummary['kpis'];
type Tone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand';

/** The four figures, in the frame's order and colours (§3.2 Admin KPI groups). */
export const KPI_ORDER: readonly { key: KpiKey; tone: Tone }[] = [
  { key: 'unassigned', tone: 'danger' },
  { key: 'meatPreparing', tone: 'warning' },
  { key: 'atKitchen', tone: 'info' },
  { key: 'readyForPickup', tone: 'success' },
];

/** §3, §5.7: «إعادة جدولة» from `unassigned` up to `cooking`; `ready`, `picked_up` and `cancelled` refuse it. */
/** §3: the meat is at (or on its way to) the kitchen; a reschedule keeps the kitchen, over capacity if need be. */
export const MEAT_AT_KITCHEN: readonly JobStatus[] = ['meat_sent', 'received', 'cooking'];
export const RESCHEDULABLE = ['unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking'] as const satisfies readonly JobStatus[];
const canReschedule = (status: JobStatus) => (RESCHEDULABLE as readonly JobStatus[]).includes(status);
/**
 * The job's order type, or null while the API doesn't send it. shortcut: AdminCookingJobResponseDto has no `orderType`
 * yet (asked of the manager as required); read it as `j.orderType` once the schema has it.
 */
export const orderTypeOf = (j: AdminCookingJob): OrderType | null => ('orderType' in j && typeof j.orderType === 'string' ? (j.orderType as OrderType) : null);

/**
 * The row's actions: assign while unassigned; reassign (and «تم إرسال اللحم» once the meat is being prepared) until the
 * meat leaves; then the order. «إعادة جدولة» last, while the job may still move (§5.7).
 */
export function rowActions(status: JobStatus, orderType: OrderType | null = null): ('assign' | 'reassign' | 'meatSent' | 'view' | 'reschedule')[] {
  const main: ('assign' | 'reassign' | 'meatSent' | 'view')[] =
    status === 'unassigned' ? ['assign'] : status === 'assigned' ? ['reassign'] : status === 'meat_preparing' ? ['reassign', 'meatSent'] : ['view'];
  // Without the order type an Adha job would get the plain date dialog (no slot): hidden until the API sends it.
  return canReschedule(status) && orderType !== null ? [...main, 'reschedule'] : main;
}

/** The dish cell: the first dish, and how many more dishes the job holds. */
export const itemSummary = (items: JobItem[], lang: 'ar' | 'en') => ({ name: items[0]?.dish.name[lang] ?? '', more: Math.max(0, items.length - 1) });

/** Whether an instant falls on `today` or the day after, in Riyadh. */
export function dueDay(iso: string, today: string): 'today' | 'tomorrow' | 'other' {
  const d = riyadhToday(new Date(iso));
  return d === today ? 'today' : d === addDays(today, 1) ? 'tomorrow' : 'other';
}

/** «تم إرسال اللحم»: the driver's name 2–80 characters and a Saudi mobile (§5.7). */
export const COURIER_NAME = { min: 2, max: 80 } as const;
export function meatSentErrors(name: string, phone: string) {
  const n = name.trim().length;
  return { name: n < COURIER_NAME.min || n > COURIER_NAME.max, phone: !toE164(phone) };
}
