// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Jobs seeded on today
// and the next three Riyadh days (the frame's rows 253:97310), four kitchens of its own (the kitchens screen has its own
// mock). It moves the jobs as §3 does (assign, reassign moving the day load, meat-sent, reschedule) and computes the
// summary and candidates from its state. `kitchens` off answers FEATURE_DISABLED; an admin token ending in «-limited» PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import { mockFlags } from '@/features/flags/backend.mock';
import { mockOperations } from '@/features/operations/backend.mock';
import type { Schemas } from '@/api/client';
import type { CookingBackend } from './backend';
import { type AdminCookingJob, type Candidate, type CookingSummary, type JobStatus, type KpiKey, MEAT_AT_KITCHEN, RESCHEDULABLE, type RescheduleDayList } from './types';

type Bilingual = Schemas['LocalizedTextResponseDto'];
type Ref = Schemas['CookingNamedRefResponseDto'];

const id = (prefix: string, n: number) => `c00c1700-${prefix}-4000-8000-${String(n).padStart(12, '0')}`;
const LEAD_MINUTES = 420;

const ZONES = {
  north: { id: id('0001', 1), name: { ar: 'شمال الرياض', en: 'North Riyadh' } },
  center: { id: id('0001', 2), name: { ar: 'وسط الرياض', en: 'Central Riyadh' } },
  kharj: { id: id('0001', 3), name: { ar: 'الخرج', en: 'Al Kharj' } },
  south: { id: id('0001', 4), name: { ar: 'جنوب الرياض', en: 'South Riyadh' } },
} satisfies Record<string, Ref>;
type Zone = keyof typeof ZONES;

const DISHES = {
  mandi: { id: id('0002', 1), name: { ar: 'مندي لحم', en: 'Lamb mandi' }, serves: 4 },
  kabsa: { id: id('0002', 2), name: { ar: 'كبسة لحم', en: 'Lamb kabsa' }, serves: 3 },
  whole: { id: id('0002', 3), name: { ar: 'مفطح خروف كامل', en: 'Whole stuffed lamb' }, serves: 20 },
  mathbi: { id: id('0002', 4), name: { ar: 'مظبي ضأن', en: 'Grilled lamb mathbi' }, serves: 4 },
  grill: { id: id('0002', 5), name: { ar: 'مشاوي مشكّلة', en: 'Mixed grill' }, serves: 3 },
};
type DishKey = keyof typeof DISHES;

type MockKitchen = {
  id: string; name: Bilingual; status: 'active' | 'paused'; dailyCapacity: number; zones: Zone[]; dishes: DishKey[];
  /** Distance to each served zone's addresses, km (the mock's stand-in for the straight-line distance). */
  km: Partial<Record<Zone, number>>;
  /** Today's load from jobs not on this mock's list (so «مكتمل» shows). */
  otherLoadToday: number;
  /** Booked out by other orders from this many days after today on: a job moved there finds the kitchen full (§5.7). */
  fullFrom?: number;
};
const KITCHENS: MockKitchen[] = [
  { id: id('0003', 1), name: { ar: 'مطبخ جزلة المركزي', en: 'Jazlah Central Kitchen' }, status: 'active', dailyCapacity: 120, zones: ['north', 'center'], dishes: ['mandi', 'kabsa', 'whole', 'mathbi', 'grill'], km: { north: 9.8, center: 4.2 }, otherLoadToday: 82 },
  { id: id('0003', 2), name: { ar: 'مطبخ شمال الرياض', en: 'North Riyadh Kitchen' }, status: 'active', dailyCapacity: 80, zones: ['north'], dishes: ['mandi', 'kabsa', 'mathbi'], km: { north: 3.1 }, otherLoadToday: 76, fullFrom: 3 },
  { id: id('0003', 3), name: { ar: 'مطبخ الخرج', en: 'Al Kharj Kitchen' }, status: 'active', dailyCapacity: 60, zones: ['kharj', 'center'], dishes: ['mandi', 'kabsa', 'grill'], km: { kharj: 2.5, center: 31.6 }, otherLoadToday: 20, fullFrom: 3 },
  { id: id('0003', 4), name: { ar: 'مطبخ الدرعية', en: 'Diriyah Kitchen' }, status: 'paused', dailyCapacity: 40, zones: ['north', 'center'], dishes: ['mandi', 'kabsa'], km: { north: 12.4, center: 14 }, otherLoadToday: 0 },
];
const ref = (k: MockKitchen): Ref => ({ id: k.id, name: k.name });

/** The KPI group of each status (§3.2); picked-up and cancelled jobs count in none. */
const KPI_GROUP: Record<JobStatus, KpiKey | null> = {
  unassigned: 'unassigned', assigned: 'meatPreparing', meat_preparing: 'meatPreparing',
  meat_sent: 'atKitchen', received: 'atKitchen', cooking: 'atKitchen', ready: 'readyForPickup', picked_up: null, cancelled: null,
};

/** The jobs, and each Adha job's slot (the order's `adha.slotId`, not on the job). */
type State = { jobs: AdminCookingJob[]; slots: Map<string, string> };
const g = globalThis as { __cooking?: State };

/** A Riyadh wall-clock time on a `YYYY-MM-DD` day, as UTC ISO (Riyadh is UTC+3 all year). */
const at = (date: string, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number) as [number, number];
  return new Date(Date.parse(`${date}T00:00:00Z`) + ((h - 3) * 60 + m) * 60_000).toISOString();
};
const minus = (iso: string, minutes: number) => new Date(Date.parse(iso) - minutes * 60_000).toISOString();
const STEPS = ['unassigned', 'assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up'] as const;
const STAMP: Partial<Record<AdminCookingJob['status'], keyof AdminCookingJob['timestamps']>> = {
  assigned: 'assignedAt', meat_preparing: 'meatPreparingAt', meat_sent: 'meatSentAt', received: 'meatReceivedAt', cooking: 'cookingAt', ready: 'readyAt', picked_up: 'pickedUpAt',
};

/** Seed job ids, `JOB_IDS[n]` for the n-th row below (today's rows first, in the frame's order). */
export const JOB_IDS = Array.from({ length: 17 }, (_, i) => id('0004', i + 1));

/** The mock's Adha season: tomorrow to three days on, three slots a day; the second slot of the second day is full. */
const SEASON_DAYS = [1, 2, 3];
const SLOT_TIMES = [['06:00', '08:00'], ['08:00', '10:00'], ['10:00', '12:00']] as const;
const seasonSlot = (day: number, i: number) => id('0006', day * 10 + i);
const seasonDay = (day: number) => ({
  date: addDays(riyadhToday(), day), isAvailable: true, reason: null, window: null, label: null, hijriDay: 9 + day,
  slots: SLOT_TIMES.map(([start, end], i) => {
    const remaining = day === 2 && i === 1 ? 0 : 12 - i * 4;
    return { id: seasonSlot(day, i), start, end, capacity: 12, remaining, isAvailable: remaining > 0 };
  }),
});

function seed(): State {
  const today = riyadhToday();
  let n = 0;
  const job = (day: number, number: string, status: AdminCookingJob['status'], lines: [DishKey, number][], kitchen: number | null, zone: Zone, time: string, extra: Partial<AdminCookingJob> = {}): AdminCookingJob => {
    const date = addDays(today, day);
    const dueAt = at(date, time);
    const items = lines.map(([d, q]) => ({ dish: { id: DISHES[d].id, name: DISHES[d].name }, quantity: q, servings: DISHES[d].serves * q, notes: null }));
    const timestamps: AdminCookingJob['timestamps'] = { assignedAt: null, meatPreparingAt: null, meatSentAt: null, meatReceivedAt: null, cookingAt: null, readyAt: null, pickedUpAt: null, deliveredAt: null, cancelledAt: null };
    const reached = status === 'cancelled' ? 0 : STEPS.indexOf(status);
    STEPS.slice(1, reached + 1).forEach((s, i) => (timestamps[STAMP[s]!] = minus(dueAt, 420 - i * 50)));
    if (status === 'cancelled') timestamps.cancelledAt = minus(dueAt, 300);
    const k = kitchen === null ? null : KITCHENS[kitchen]!;
    return {
      id: JOB_IDS[n]!, orderId: id('0005', ++n), orderNumber: `JZ-${date.slice(2).replace(/-/g, '')}-${number}`, status, items,
      quantity: items.reduce((s, i) => s + i.quantity, 0), servings: items.reduce((s, i) => s + i.servings, 0),
      kitchen: k && ref(k), zone: ZONES[zone], dueAt, assignBy: minus(dueAt, LEAD_MINUTES), assignedBy: k ? 'auto' : null,
      customerNotes: null, occasionTypeName: null, vendorName: { ar: 'جزلة', en: 'Jazlah' },
      meatCourier: reached >= STEPS.indexOf('meat_sent') ? { name: 'سعد الغامدي', phone: '+966551234567' } : null, timestamps,
      lateMinutes: status === 'ready' || status === 'picked_up' ? 0 : null, orderType: 'cooked', ...extra,
    };
  };
  return {
    jobs: [
      job(0, '0482', 'unassigned', [['mandi', 2]], null, 'north', '12:30', { customerNotes: 'بدون بهارات حارة' }),
      job(0, '0479', 'unassigned', [['kabsa', 2]], null, 'south', '13:00'),
      job(0, '0475', 'meat_preparing', [['whole', 1]], 0, 'center', '13:30', { occasionTypeName: { ar: 'عقيقة', en: 'Aqiqah' } }),
      job(0, '0471', 'received', [['mathbi', 1]], 1, 'north', '14:00'),
      job(0, '0466', 'cooking', [['mandi', 2], ['kabsa', 1]], 2, 'kharj', '14:30'),
      job(0, '0460', 'ready', [['grill', 2]], 0, 'center', '11:00', { lateMinutes: 95 }),
      job(0, '0455', 'picked_up', [['kabsa', 4]], 1, 'north', '10:30'),
      job(0, '0484', 'assigned', [['mandi', 1]], 0, 'north', '16:00'),
      job(0, '0477', 'meat_sent', [['kabsa', 2]], 2, 'center', '15:00'),
      job(0, '0450', 'cancelled', [['mandi', 1]], null, 'north', '12:00'),
      job(1, '0012', 'unassigned', [['mandi', 3]], null, 'center', '13:00'),
      job(1, '0015', 'assigned', [['whole', 1]], 0, 'north', '18:00'),
      job(1, '0018', 'assigned', [['kabsa', 2]], 2, 'kharj', '20:00'),
      job(2, '0004', 'assigned', [['mandi', 2]], 1, 'north', '13:30'),
      job(2, '0009', 'unassigned', [['grill', 1]], null, 'kharj', '19:00'),
      job(3, '0002', 'assigned', [['mathbi', 2]], 0, 'center', '12:00'),
      // An Eid al-Adha order cooked by the central kitchen, on the season's first slot of tomorrow.
      job(1, '0021', 'assigned', [['mandi', 1]], 0, 'center', '06:00', { orderType: 'adha' }),
    ],
    slots: new Map([[JOB_IDS[16]!, seasonSlot(1, 0)]]),
  };
}
const state = (): State => (g.__cooking ??= seed());
/** Back to the seed, for the e2e specs that move jobs (POST /api/mock-cooking, test builds only). */
export const resetMockCooking = () => void (g.__cooking = seed());
const slotOf = (j: AdminCookingJob) => state().slots.get(j.id);

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'kitchens' } } as const;
/** The flag, then the permission, as the API's guards. */
async function refused(token: string) {
  const flags = await mockFlags.flags('');
  if (!flags.ok || !flags.data.kitchens) return disabled;
  return token.endsWith('-limited') ? denied : null;
}
const dayOf = (j: AdminCookingJob) => riyadhToday(new Date(j.dueAt));
const live = (j: AdminCookingJob) => j.status !== 'cancelled';
const sorted = (jobs: AdminCookingJob[]) => [...jobs].sort((a, b) => a.dueAt.localeCompare(b.dueAt) || a.id.localeCompare(b.id));
const find = (jobId: string) => state().jobs.find((j) => j.id === jobId);

/** A kitchen's booked dishes on a day: its live jobs (picked-up ones included), plus the seeded load from elsewhere. */
const booked = (k: MockKitchen, date: string, except?: string) =>
  state().jobs.filter((j) => live(j) && j.id !== except && j.kitchen?.id === k.id && dayOf(j) === date).reduce((s, j) => s + j.quantity, 0) +
  (date === riyadhToday() ? k.otherLoadToday : 0) + (k.fullFrom !== undefined && date >= addDays(riyadhToday(), k.fullFrom) ? k.dailyCapacity : 0);

function candidate(k: MockKitchen, j: AdminCookingJob): Candidate {
  const zone = (Object.keys(ZONES) as Zone[]).find((z) => ZONES[z].id === j.zone?.id);
  const servesZone = !!zone && k.zones.includes(zone);
  const cooksDishes = j.items.every((i) => k.dishes.some((d) => DISHES[d].id === i.dish.id));
  const remaining = Math.max(0, k.dailyCapacity - booked(k, dayOf(j), j.id));
  return {
    kitchenId: k.id, name: k.name, status: k.status, remaining, servesZone, cooksDishes, distanceKm: (zone && k.km[zone]) ?? null,
    available: k.status === 'active' && servesZone && cooksDishes && remaining >= j.quantity,
  };
}
const candidates = (j: AdminCookingJob) =>
  KITCHENS.map((k) => candidate(k, j)).sort((a, b) => Number(b.available) - Number(a.available) || (a.distanceKm ?? 1e9) - (b.distanceKm ?? 1e9));

/** A cooked delivery order's days, as the orders mock's checkout days: today past the cut-off, the closed days, the horizon. */
async function dayRefusal(date: string): Promise<string | null> {
  const r = await mockOperations.get('mock', 'ar');
  if (!r.ok) return 'CLOSED';
  const today = riyadhToday();
  if (date <= today) return 'PAST_CUTOFF';
  if (date >= addDays(today, r.data.bookingHorizonDays)) return 'OUTSIDE_HORIZON';
  return r.data.closedDays.some((c) => c.date === date && (c.scope === 'both' || c.scope === 'delivery')) ? 'CLOSED' : null;
}
/** The job's due time on another day, same Riyadh wall-clock time (Riyadh has no DST). */
const moveTo = (j: AdminCookingJob, date: string) => new Date(Date.parse(j.dueAt) + (Date.parse(date) - Date.parse(dayOf(j)))).toISOString();

const transition = (status: string, action: string) => ({ ok: false, code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED', status: 409, details: { status, action } }) as const;

export const mockCooking: CookingBackend = {
  async list(token, _l, { date = riyadhToday(), status, kitchenId, cursor, limit = 20 }) {
    const no = await refused(token);
    if (no) return no;
    const rows = sorted(state().jobs.filter((j) => dayOf(j) === date && (!status || j.status === status) && (!kitchenId || j.kitchen?.id === kitchenId)));
    const start = cursor ? Number(cursor) || 0 : 0;
    return { ok: true, data: { items: rows.slice(start, start + limit), nextCursor: start + limit < rows.length ? String(start + limit) : null } };
  },
  async get(token, _l, jobId) {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    return j ? { ok: true, data: j } : notFound;
  },
  async summary(token, _l, query): Promise<ApiResult<CookingSummary>> {
    const no = await refused(token);
    if (no) return no;
    const today = riyadhToday();
    const { from = today, to = addDays(today, 6), date = today } = query;
    const span = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    if (span < 0 || span > 30) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'to', constraints: [span < 0 ? 'minRange' : 'maxRange'] }] };
    const jobs = state().jobs.filter(live);
    const days = Array.from({ length: span + 1 }, (_, i) => addDays(from, i)).map((d) => ({ date: d, count: jobs.filter((j) => dayOf(j) === d).length }));
    const kpis: CookingSummary['kpis'] = { unassigned: 0, meatPreparing: 0, atKitchen: 0, readyForPickup: 0 };
    for (const j of jobs) if (dayOf(j) === date && KPI_GROUP[j.status]) kpis[KPI_GROUP[j.status]!]++;
    const stuck = jobs.filter((j) => dayOf(j) === date && j.status === 'unassigned' && !candidates(j).some((c) => c.available));
    const assignBy = stuck.map((j) => j.assignBy).sort()[0] ?? null;
    return { ok: true, data: { days, date, kpis, noKitchen: { count: stuck.length, assignBy } } };
  },
  async candidates(token, _l, jobId) {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    return j ? { ok: true, data: { items: candidates(j) } } : notFound;
  },
  async assign(token, _l, jobId, { kitchenId }) {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    const k = KITCHENS.find((x) => x.id === kitchenId);
    if (!j || !k) return notFound;
    if (!['unassigned', 'assigned', 'meat_preparing'].includes(j.status)) return transition(j.status, 'assign');
    const c = candidate(k, j);
    if (k.status === 'paused') return { ok: false, code: 'KITCHEN_PAUSED', status: 409 };
    if (!c.servesZone) return { ok: false, code: 'KITCHEN_ZONE_NOT_SERVED', status: 422 };
    if (!c.cooksDishes) {
      const dishIds = j.items.map((i) => i.dish.id).filter((d) => !k.dishes.some((x) => DISHES[x].id === d));
      return { ok: false, code: 'KITCHEN_DISH_NOT_COOKED', status: 422, details: { dishIds } };
    }
    if (c.remaining < j.quantity) return { ok: false, code: 'KITCHEN_FULL', status: 409, details: { date: dayOf(j), remaining: c.remaining } };
    // The load is computed from the jobs, so moving `kitchen` moves it.
    const now = new Date().toISOString();
    Object.assign(j, { kitchen: ref(k), assignedBy: 'admin' });
    if (j.status === 'unassigned') Object.assign(j, { status: 'assigned', timestamps: { ...j.timestamps, assignedAt: now } });
    return { ok: true, data: j };
  },
  async meatSent(token, _l, jobId, { courierName, courierPhone }) {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    if (!j) return notFound;
    if (j.status !== 'meat_preparing') return transition(j.status, 'meat-sent');
    Object.assign(j, { status: 'meat_sent', meatCourier: { name: courierName, phone: courierPhone }, timestamps: { ...j.timestamps, meatSentAt: new Date().toISOString() } });
    return { ok: true, data: j };
  },
  async rescheduleDays(token, _l, jobId): Promise<ApiResult<RescheduleDayList>> {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    if (!j) return notFound;
    if (!(RESCHEDULABLE as readonly JobStatus[]).includes(j.status)) return transition(j.status, 'reschedule');
    // The manager's rule (2026-12-24): a day answered available always passes in the POST; one no kitchen can take is FULL.
    const atKitchen = MEAT_AT_KITCHEN.includes(j.status);
    const noKitchen = (date: string) => !atKitchen && !candidates({ ...j, dueAt: moveTo(j, date) }).some((c) => c.available);
    // An Adha job: the season's days with their slots, its own day kept (another slot of it is a move).
    if (j.orderType === 'adha') {
      return { ok: true, data: { items: SEASON_DAYS.map(seasonDay).map((d) => (noKitchen(d.date) ? { ...d, isAvailable: false, reason: 'FULL' as const } : d)) } };
    }
    const r = await mockOperations.get('mock', 'ar');
    const horizon = r.ok ? r.data.bookingHorizonDays : 7;
    const items = await Promise.all(Array.from({ length: horizon }, (_, i) => addDays(riyadhToday(), i)).filter((d) => d !== dayOf(j)).map(async (date) => {
      const reason = (await dayRefusal(date)) ?? (noKitchen(date) ? 'FULL' : null);
      return { date, isAvailable: !reason, reason: reason as RescheduleDayList['items'][number]['reason'], window: reason || !r.ok ? null : r.data.deliveryWindow, label: null, hijriDay: null, slots: null };
    }));
    return { ok: true, data: { items } };
  },
  // The API's order of checks (RescheduleCookingJobUseCase): the status, its own day, a fitting kitchen before the meat
  // is sent (DAY_FULL), then the order's day (DAY_NOT_AVAILABLE); an Adha job's slot as the order's reschedule (#131).
  // shortcut: the orders mock's order keeps its day.
  async reschedule(token, _l, jobId, { date, slotId }) {
    const no = await refused(token);
    if (no) return no;
    const j = find(jobId);
    if (!j) return notFound;
    if (!(RESCHEDULABLE as readonly JobStatus[]).includes(j.status)) return transition(j.status, 'reschedule');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'date', constraints: ['isDateString'] }] };
    const adha = j.orderType === 'adha';
    if (!adha && slotId) return { ok: false, code: 'ADHA_SLOT_REQUIRED', status: 422, details: { reason: 'notAdhaCart' } };
    if (adha && !slotId) return { ok: false, code: 'ADHA_SLOT_REQUIRED', status: 422, details: { reason: 'missing' } };
    let start: string | undefined; // an Adha job is due at its new slot's start
    if (adha) {
      const day = SEASON_DAYS.map(seasonDay).find((d) => d.date === date);
      if (!day) return { ok: false, code: 'DAY_NOT_AVAILABLE', status: 409, details: { reason: 'NOT_SEASON_DAY' } };
      const slot = day.slots.find((x) => x.id === slotId);
      if (!slot) return { ok: false, code: 'ADHA_SLOT_REQUIRED', status: 422, details: { reason: 'notOnDate' } };
      if (date === dayOf(j) && slotId === slotOf(j)) return { ok: false, code: 'RESCHEDULE_SAME_DAY', status: 409 };
      if (!slot.isAvailable) return { ok: false, code: 'DAY_FULL', status: 409, details: { slotId, remaining: 0 } };
      start = slot.start;
    } else if (date === dayOf(j)) return { ok: false, code: 'DAY_NOT_AVAILABLE', status: 409 };
    const dueAt = start ? at(date, start) : moveTo(j, date);
    const moved = { ...j, dueAt };
    const atKitchen = MEAT_AT_KITCHEN.includes(j.status);
    if (!atKitchen && !candidates(moved).some((c) => c.available)) return { ok: false, code: 'DAY_FULL', status: 409 };
    const reason = adha ? null : await dayRefusal(date);
    if (reason) return { ok: false, code: 'DAY_NOT_AVAILABLE', status: 409, details: { reason } };
    // D10: its own kitchen if it still fits the new day, else the nearest other fitting one (an unassigned job gets one
    // too); never back to unassigned. From meat_sent on the kitchen keeps it.
    const own = KITCHENS.find((k) => k.id === j.kitchen?.id);
    const to = atKitchen || (own && candidate(own, moved).available) ? own : KITCHENS.find((k) => k.id === candidates(moved).find((c) => c.available)?.kitchenId);
    Object.assign(j, { dueAt, assignBy: minus(dueAt, LEAD_MINUTES) });
    if (adha) state().slots.set(j.id, slotId!);
    if (to && to !== own) Object.assign(j, { kitchen: ref(to), assignedBy: 'auto' });
    if (j.status === 'unassigned') Object.assign(j, { status: 'assigned', timestamps: { ...j.timestamps, assignedAt: new Date().toISOString() } });
    return { ok: true, data: j };
  },
};
