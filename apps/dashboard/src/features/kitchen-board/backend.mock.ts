// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. One kitchen
// («مطبخ الريان») with the Figma board's cards (131:79506, order numbers as JZ-yymmdd-nnnn) for today, jobs on the next
// days, and a finished list with on-time, late and cancelled rows. Transitions follow contract §3 (a replay answers the
// job unchanged); the `kitchens` flag off answers FEATURE_DISABLED (404) except `me` (D-10); «-limited» tokens are
// PERMISSION_DENIED, as in the other mocks.
import { mockFlags } from '@/features/flags/backend.mock';
import type { BoardColumn, JobStatus, JobTimestamps, KitchenJob } from '@/features/kitchens/contract.tmp';
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import type { KitchenBoardBackend } from './backend';

const PAGE = 10;
const MIN = 60_000;
const KITCHEN = { id: 'c0c00000-0000-4000-8000-000000000001', name: { ar: 'مطبخ الريان', en: 'Al Rayyan Kitchen' }, status: 'active' as const };
const DISHES = {
  mandi: { id: 'd1500000-0000-4000-8000-000000000001', name: { ar: 'مندي لحم', en: 'Lamb mandi' }, serves: 4 },
  kabsa: { id: 'd1500000-0000-4000-8000-000000000002', name: { ar: 'كبسة لحم', en: 'Lamb kabsa' }, serves: 4 },
  mathbi: { id: 'd1500000-0000-4000-8000-000000000003', name: { ar: 'مظبي ضأن', en: 'Lamb mathbi' }, serves: 4 },
  grill: { id: 'd1500000-0000-4000-8000-000000000004', name: { ar: 'مشاوي مشكّلة', en: 'Mixed grill' }, serves: 3 },
  mufattah: { id: 'd1500000-0000-4000-8000-000000000005', name: { ar: 'مفطح', en: 'Whole lamb' }, serves: 10 },
};
const OCCASIONS = {
  aqiqah: { ar: 'عقيقة', en: 'Aqiqah' }, walima: { ar: 'وليمة', en: 'Banquet' }, iftar: { ar: 'تفطير', en: 'Iftar' }, azima: { ar: 'عزيمة', en: 'Gathering' },
};
const COLUMN: Record<JobStatus, BoardColumn | null> = {
  unassigned: null, assigned: 'new', meat_preparing: 'new', meat_sent: 'new', received: 'new', cooking: 'cooking', ready: 'ready', picked_up: 'handed_over', cancelled: null,
};
// The steps in order: a seed has every stamp up to its status.
const ORDER: JobStatus[] = ['assigned', 'meat_preparing', 'meat_sent', 'received', 'cooking', 'ready', 'picked_up'];

type Seed = { dish: keyof typeof DISHES; qty: number; day: number; at: string; status: JobStatus; occasion?: keyof typeof OCCASIONS; notes?: string; late?: number; cancelled?: boolean; extra?: keyof typeof DISHES };
const SEEDS: Seed[] = [
  // Today, as in the frame.
  { dish: 'mandi', qty: 4, day: 0, at: '12:30', status: 'meat_sent', occasion: 'aqiqah', notes: 'بدون بهارات حارة، والأرز منفصل عن اللحم.' },
  { dish: 'kabsa', qty: 2, day: 0, at: '13:00', status: 'meat_preparing', occasion: 'walima' },
  { dish: 'mathbi', qty: 3, day: 0, at: '11:30', status: 'cooking', occasion: 'iftar' },
  { dish: 'mandi', qty: 6, day: 0, at: '11:00', status: 'ready', occasion: 'walima', late: 0 },
  { dish: 'grill', qty: 2, day: 0, at: '10:00', status: 'picked_up', occasion: 'azima', late: 0 },
  // The next days.
  { dish: 'mufattah', qty: 1, day: 1, at: '13:30', status: 'received', notes: 'التقديم على صينية واحدة.', extra: 'kabsa' },
  { dish: 'kabsa', qty: 5, day: 1, at: '19:00', status: 'assigned' },
  { dish: 'mandi', qty: 8, day: 3, at: '20:00', status: 'assigned', occasion: 'walima' },
  // Finished (last 30 days): on time, late, cancelled.
  { dish: 'mandi', qty: 3, day: -1, at: '13:00', status: 'picked_up', late: 0 },
  { dish: 'kabsa', qty: 4, day: -2, at: '19:00', status: 'picked_up', occasion: 'aqiqah', late: 18 },
  { dish: 'mathbi', qty: 2, day: -3, at: '12:00', status: 'picked_up', cancelled: true },
  ...Array.from({ length: 10 }, (_, i): Seed => ({ dish: (['mandi', 'kabsa', 'grill', 'mathbi', 'mufattah'] as const)[i % 5]!, qty: 2 + (i % 4), day: -4 - i * 2, at: i % 2 ? '13:00' : '20:00', status: 'picked_up', late: i % 3 === 1 ? 7 + i : 0, cancelled: i === 5 })),
];

function seed(): KitchenJob[] {
  const today = riyadhToday();
  const now = Date.now();
  return SEEDS.map((s, i) => {
    const day = addDays(today, s.day);
    const due = Date.parse(`${day}T${s.at}:00+03:00`);
    const reached = ORDER.indexOf(s.status);
    const stamp = (step: JobStatus, before: number) => (ORDER.indexOf(step) <= reached ? new Date(Math.min(due - before * MIN, now)).toISOString() : null);
    const readyAt = reached >= ORDER.indexOf('ready') ? new Date(due + (s.late ?? 0) * MIN - (s.late ? 0 : 10 * MIN)).toISOString() : null;
    const ts: JobTimestamps = {
      assignedAt: stamp('assigned', 255), meatPreparingAt: stamp('meat_preparing', 200), meatSentAt: stamp('meat_sent', 190),
      meatReceivedAt: stamp('received', 170), cookingAt: stamp('cooking', 165), readyAt,
      pickedUpAt: s.status === 'picked_up' && !s.cancelled ? new Date(Date.parse(readyAt!) + 12 * MIN).toISOString() : null, deliveredAt: null, cancelledAt: null,
    };
    if (s.cancelled) Object.assign(ts, { meatReceivedAt: null, cookingAt: null, readyAt: null, pickedUpAt: null, cancelledAt: new Date(due - 300 * MIN).toISOString() });
    const items = [s.dish, ...(s.extra ? [s.extra] : [])].map((k, n) => {
      const d = DISHES[k];
      const quantity = n === 0 ? s.qty : 1;
      return { dish: { id: d.id, name: d.name }, quantity, servings: quantity * d.serves, notes: n === 1 ? 'بدون مكسرات' : null };
    });
    const status: JobStatus = s.cancelled ? 'cancelled' : s.status;
    const job: KitchenJob = {
      id: `c0b00000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      orderNumber: `JZ-${day.slice(2).replaceAll('-', '')}-${String(42 + i).padStart(4, '0')}`,
      status, boardColumn: COLUMN[status], items, quantity: items.reduce((a, x) => a + x.quantity, 0), servings: items.reduce((a, x) => a + x.servings, 0),
      dueAt: new Date(due).toISOString(), customerNotes: s.notes ?? null, vendorName: i % 4 === 1 ? { ar: 'ملحمة النخبة', en: 'Al Nokhba Butchery' } : { ar: 'جزلة', en: 'Jazlah' },
      occasionTypeName: s.occasion ? OCCASIONS[s.occasion] : null,
      meatCourier: reached >= ORDER.indexOf('meat_sent') ? { name: 'فهد', phone: '+966500000011' } : null,
      courier: status === 'picked_up' || (status === 'ready' && i % 2 === 1) ? { name: 'سالم', phone: '+966500000022' } : null,
      timestamps: ts, lateMinutes: null,
    };
    job.lateMinutes = lateMinutes(job);
    return job;
  });
}

/** D-6: readyAt − dueAt in whole minutes, never below 0; null until ready and on cancelled jobs. */
const lateMinutes = (j: KitchenJob) => (j.status === 'cancelled' || !j.timestamps.readyAt ? null : Math.max(0, Math.floor((Date.parse(j.timestamps.readyAt) - Date.parse(j.dueAt)) / MIN)));

const g = globalThis as { __kitchenBoard?: KitchenJob[] };
const jobs = () => (g.__kitchenBoard ??= seed());

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const disabled = { ok: false, code: 'FEATURE_DISABLED', status: 404, details: { feature: 'kitchens' } } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
/** The «-limited» token, or the flag off; null when the call may go on. */
async function refused(token: string) {
  if (token.endsWith('-limited')) return denied;
  const flags = await mockFlags.flags('');
  return flags.ok && flags.data.kitchens ? null : disabled;
}

// §3: the kitchen's actions — from, to, and the stamps they set.
const MOVES = {
  received: { from: 'meat_sent', to: 'received', stamps: ['meatReceivedAt'] },
  cooking: { from: 'received', to: 'cooking', stamps: ['cookingAt'] },
  start: { from: 'meat_sent', to: 'cooking', stamps: ['meatReceivedAt', 'cookingAt'] },
  ready: { from: 'cooking', to: 'ready', stamps: ['readyAt'] },
  'request-courier': { from: 'ready', to: 'ready', stamps: [] },
} satisfies Record<string, { from: JobStatus; to: JobStatus; stamps: (keyof JobTimestamps)[] }>;

export const mockKitchenBoard: KitchenBoardBackend = {
  async me(token) {
    if (token.endsWith('-limited')) return denied;
    const flags = await mockFlags.flags('');
    return {
      ok: true,
      data: {
        userId: 'b1000000-0000-4000-8000-000000000001', phone: '+966*******67', audience: 'kitchen', organisationId: KITCHEN.id,
        sessionId: '5e550000-0000-4000-8000-000000000001', kitchen: flags.ok && flags.data.kitchens ? KITCHEN : null,
      },
    };
  },
  async jobs(token, _l, { from, to }) {
    const no = await refused(token);
    if (no) return no;
    const items = jobs().filter((j) => j.status !== 'cancelled' && riyadhToday(new Date(j.dueAt)) >= from && riyadhToday(new Date(j.dueAt)) <= to).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
    const n = (c: BoardColumn) => items.filter((j) => j.boardColumn === c).length;
    return { ok: true, data: structuredClone({ items, counts: { new: n('new'), cooking: n('cooking'), ready: n('ready'), handedOver: n('handed_over') } }) };
  },
  async finished(token, _l, cursor) {
    const no = await refused(token);
    if (no) return no;
    const since = addDays(riyadhToday(), -29);
    const end = (j: KitchenJob) => j.timestamps.pickedUpAt ?? j.timestamps.cancelledAt ?? '';
    const rows = jobs().filter((j) => (j.status === 'picked_up' || j.status === 'cancelled') && riyadhToday(new Date(end(j))) >= since).sort((a, b) => end(b).localeCompare(end(a)));
    const start = cursor ? Number(cursor) : 0;
    return { ok: true, data: structuredClone({ items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null }) };
  },
  async act(token, _l, id, action): Promise<ApiResult<KitchenJob>> {
    const no = await refused(token);
    if (no) return no;
    const j = jobs().find((x) => x.id === id);
    if (!j) return notFound;
    const move = MOVES[action];
    if (j.status === move.to) return { ok: true, data: structuredClone(j) }; // a replay: 200, unchanged
    if (j.status !== move.from) return { ok: false, code: 'COOKING_JOB_TRANSITION_NOT_ALLOWED', status: 409, details: { status: j.status, action } };
    const at = new Date().toISOString();
    for (const s of move.stamps) j.timestamps[s] = at;
    j.status = move.to;
    j.boardColumn = COLUMN[move.to];
    j.lateMinutes = lateMinutes(j);
    return { ok: true, data: structuredClone(j) };
  },
};
