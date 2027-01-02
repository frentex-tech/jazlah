// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeds are relative
// to today (Riyadh). While the `visits` flag is off (every flag starts off) every call answers 404 FEATURE_DISABLED. A
// vendor access token ending in «-limited» is answered PERMISSION_DENIED; one ending in «-novisits» is a store without
// `visitsEnabled` (§5.3): the settings write, the overrides, the calendar and the animal routes (animals.md §4) answer
// 403 VISITS_NOT_ENABLED, the bookings and the settings read still work.
// shortcut: no completion job, so a seeded checked_in/booked day goes stale on a dev server left running past midnight;
// restart it (the seeds are rebuilt per process).
import type { ApiResult } from '@/lib/auth/panel-session';
import { addDays, riyadhToday } from '@/lib/date';
import { invalidBody } from '@/lib/route';
import { mockFlags } from '../flags/backend.mock';
import type { BookingAction, VisitsBackend } from './backend';
import { dayRuleErrors, spanDays, VisitSettingsWriteSchema } from './route-schemas';
import type { RegisterAnimal } from './schema';
import { WEEKDAYS, type AnimalProduct, type CalendarDay, type DayRule, type Overrides, type Slot, type VendorAnimal, type VendorVisitAction, type VisitBooking, type VisitSettingsWrite, type VisitStatus, type Weekday } from './types';

const MIN = 60_000;
const H = 60 * MIN;
const D = 24 * H;
const PAGE = 20;
const HORIZON = 30; // visits.md §8 bookingHorizonDays
const DEPOSIT_HOURS = 48; // visits.md §8 depositPayHours
const VENDOR_ID = '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060';
const PHOTO = '/login/vendor.jpg';
/** Readable fixed ids (prefixes: 5a booking, 5c customer, 5d product, 5f size, 5e animal). */
const uid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** A Riyadh day and time (UTC+3, no DST) as the UTC instant. */
const instant = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00+03:00`).toISOString();
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();
const weekdayOf = (date: string) => WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]!;

const two = (): Slot[] => [{ start: '09:00', end: '12:00', capacity: 20 }, { start: '16:00', end: '19:00', capacity: 20 }];
/** visits.md §8 `visits.defaultSlots`. */
const DEFAULTS: Record<Weekday, Slot[]> = { sun: two(), mon: two(), tue: two(), wed: two(), thu: two(), fri: [{ start: '16:00', end: '19:00', capacity: 20 }], sat: two() };

/** The mock vendor's own store (animals.md §3.1 `vendor`). */
const STORE = { id: uid('5d900000', 1), nameAr: 'مزرعة الخير', nameEn: 'Al Khair Farm', isPlatform: false };
const PRODUCTS: AnimalProduct[] = [
  { id: uid('5d000000', 1), nameAr: 'نعيمي', nameEn: 'Naimi', sizes: [{ id: uid('5f000000', 1), nameAr: 'جذع', nameEn: 'Jadha' }, { id: uid('5f000000', 2), nameAr: 'ثني', nameEn: 'Thani' }] },
  { id: uid('5d000000', 2), nameAr: 'حري', nameEn: 'Harri', sizes: [{ id: uid('5f000000', 3), nameAr: 'حاشي', nameEn: 'Hashi' }] },
];

type Stored = Omit<VisitBooking, 'feeCreditHalalas' | 'allowedActions' | 'animals'>;
type Animal = Omit<VendorAnimal, 'customer' | 'vendorAllowedActions'>;
type State = {
  settings: VisitSettingsWrite;
  weekdays: Partial<Record<Weekday, DayRule>>;
  dates: Record<string, DayRule>;
  bookings: Stored[];
  animals: Animal[];
  animalSeq: number;
};

function seed(): State {
  const today = riyadhToday();
  const customer = (n: number, name: string | null) => ({ id: uid('5c000000', n), name, phone: `+9665${String(n).padStart(8, '0')}` });
  const booking = (n: number, who: ReturnType<typeof customer>, date: string, start: string, visitors: number, paidWith: Stored['paidWith'], extra: Partial<Stored> = {}): Stored => {
    const end = start === '09:00' ? '12:00' : start === '08:00' ? '11:00' : start === '00:00' ? '03:00' : '19:00';
    const startsAt = instant(date, start);
    const bookedAt = plus(startsAt, -3 * D - 5 * H);
    return {
      id: uid('5a000000', n), number: `VS-${4820 + n}`, status: 'booked', customer: who, date, start, end, startsAt, endsAt: instant(date, end), visitors,
      feeHalalas: paidWith ? 5000 : 0, feeCreditAvailable: true, feePaid: !!paidWith, paidWith, feePaidAt: paidWith && bookedAt,
      cancelledBy: null, cancelReason: null, refundHalalas: null, refundStatus: null, bookedAt, checkedInAt: null, completedAt: null, cancelledAt: null, noShowAt: null,
      createdAt: plus(bookedAt, -MIN), ...extra,
    };
  };
  const yesterday = addDays(today, -1);
  const done = booking(5, customer(15, 'سلمان الشهري'), yesterday, '16:00', 2, 'card', {
    status: 'completed', checkedInAt: instant(yesterday, '16:20'), completedAt: instant(today, '00:00'),
  });
  const bookings: Stored[] = [
    booking(1, customer(11, 'محمد العتيبي'), today, '16:00', 3, 'card'),
    // At 00:00 (no such slot, so a kept booking): started at any hour of today, so no-show is always offered. The 16:00
    // one above offers check-in at any hour; its no-show depends on the clock, so specs don't assert it.
    booking(2, customer(12, 'فهد القحطاني'), today, '00:00', 2, 'wallet'),
    booking(3, customer(13, 'عبدالرحمن الدوسري'), today, '09:00', 4, 'mada', { status: 'checked_in', checkedInAt: instant(today, '09:10') }),
    booking(4, customer(14, null), addDays(today, 1), '09:00', 1, 'card'),
    done,
    booking(6, customer(16, 'نورة المطيري'), addDays(today, 3), '16:00', 5, 'card', {
      status: 'cancelled', cancelledBy: 'customer', cancelReason: 'ظرف طارئ', refundHalalas: 5000, refundStatus: 'refunded', cancelledAt: plus(instant(today, '08:00'), -D),
    }),
    booking(7, customer(17, 'خالد الحربي'), yesterday, '09:00', 2, 'wallet', { status: 'no_show', noShowAt: instant(yesterday, '12:30') }),
    // Kept on a date whose override moved the slots (D4): keptBookings 1.
    booking(8, customer(18, 'تركي العنزي'), addDays(today, 4), '16:00', 3, 'mada'),
    // Free at booking time (the fee was 0 then): no payment, no refund.
    booking(9, customer(19, 'ريم الزهراني'), addDays(today, 8), '16:00', 2, null, { feeCreditAvailable: false }),
  ];
  const registeredAt = instant(yesterday, '17:00');
  const animal: Animal = {
    id: uid('5e000000', 1), number: 'AN-000123', status: 'deposit_paid', bookingId: done.id,
    vendor: STORE, depositPayment: { id: uid('5b100000', 1), method: 'mada', status: 'captured', amountHalalas: 50000, createdAt: plus(registeredAt, H), occasionPart: null },
    product: { id: PRODUCTS[0]!.id, nameAr: 'نعيمي', nameEn: 'Naimi', imageUrl: null }, size: { ...PRODUCTS[0]!.sizes[0]! },
    tagNumber: 'SA-4471', weightKg: 38.5, ageMonths: 14, photo: { id: uid('5b000000', 1), url: `${PHOTO}?animal=1` },
    agreedPriceHalalas: 210000, depositHalalas: 50000, visitFeeCreditHalalas: 5000, remainingBeforeFeesHalalas: 155000,
    depositDueAt: plus(registeredAt, DEPOSIT_HOURS * H), depositPaidWith: 'mada', refundStatus: null, occasionRequestId: null, cancelReason: null, cancelNote: null,
    registeredAt, depositPaidAt: plus(registeredAt, 2 * H), scheduledAt: null, slaughteredAt: null, cancelledAt: null, updatedAt: plus(registeredAt, 2 * H), order: null,
  };
  return {
    settings: { visitFeeHalalas: 5000, feeCreditAvailable: true, farm: { latitude: 24.7136, longitude: 46.6753, address: 'مزرعة الخير، طريق الثمامة، الرياض', instructions: { ar: 'ادخل من البوابة الشمالية واتصل عند الوصول.', en: null } } },
    weekdays: { fri: { closed: true, slots: [] } },
    dates: { [addDays(today, 4)]: { closed: false, slots: [{ start: '08:00', end: '11:00', capacity: 10 }] } },
    bookings,
    animals: [animal],
    animalSeq: 123,
  };
}

const g = globalThis as { __visits?: State };
const state = () => (g.__visits ??= seed());

// ——— Answers ———

const MESSAGES: Record<string, [ar: string, en: string]> = {
  NOT_FOUND: ['ما لقينا اللي تدوّر عليه', 'The requested resource was not found.'],
  PERMISSION_DENIED: ['ما عندك صلاحية لهالإجراء، كلّم مدير الحساب', 'Your account does not have the permission for this action.'],
  // eslint-disable-next-line no-restricted-syntax -- the API's English message («right now»), not a class name
  FEATURE_DISABLED: ['هالخدمة غير متاحة حاليًا', 'This feature is not available right now.'],
  VALIDATION_FAILED: ['تأكد من البيانات المدخلة', 'Check the values you entered.'],
  VISITS_NOT_ENABLED: ['الزيارات غير مفعّلة لمتجرك، كلّم إدارة جزلة', "Visits aren't enabled for your store. Contact Jazlah."],
  VISIT_ACTION_NOT_ALLOWED: ['هذا الإجراء غير متاح لهذه الزيارة', "This action isn't available for this visit."],
  // animals.md §8
  ANIMAL_STATUS_CONFLICT: ['ما تقدر تسوي هذا الحين، حالة الذبيحة تغيّرت. حدّث الصفحة.', "You can't do this now; the animal's status changed. Refresh."],
  ANIMAL_DEPOSIT_TOO_HIGH: ['العربون لازم يكون أقل من السعر المتفق عليه أو يساويه.', "The deposit can't be more than the agreed price."],
  ANIMAL_TAG_TAKEN: ['رقم الأذن مستخدم لذبيحة ثانية.', 'This tag number is already used for another animal.'],
};
const fail = (lang: string, code: string, status: number, details?: unknown) =>
  ({ ok: false as const, code, status, details, message: MESSAGES[code]?.[lang === 'en' ? 1 : 0] });
const invalid = (lang: string, field: string, constraints: string[]) => fail(lang, 'VALIDATION_FAILED', 400, [{ field, constraints }]);
const notFound = (lang: string) => fail(lang, 'NOT_FOUND', 404);
const ok = <T>(data: T, status?: number): ApiResult<T> => ({ ok: true, data: structuredClone(data), ...(status && { status }) });
const notEnabled = (token: string) => token.endsWith('-novisits');

/** Flag (404) → permission (403) → `visitsEnabled` where §5.3 asks for it (403): null when the call may go on. */
async function guard(token: string, lang: string, needsEnabled = false) {
  const f = await mockFlags.flags('ar');
  if (!f.ok || !f.data.visits) return fail(lang, 'FEATURE_DISABLED', 404, { feature: 'visits' });
  if (token.endsWith('-limited')) return fail(lang, 'PERMISSION_DENIED', 403);
  return needsEnabled && notEnabled(token) ? fail(lang, 'VISITS_NOT_ENABLED', 403) : null;
}

const settingsView = (token: string) => {
  const { farm, ...rest } = state().settings;
  const visitsEnabled = !notEnabled(token);
  return {
    vendorId: VENDOR_ID, visitsEnabled, ...rest,
    farm: farm && { ...farm, instructions: farm.instructions ? { ar: farm.instructions.ar ?? null, en: farm.instructions.en ?? null } : null, phone: '+966500000001', directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${farm.latitude},${farm.longitude}` },
    offered: visitsEnabled && farm !== null,
  };
};

// ——— Slots (D3, D4) ———

const ACTIVE: VisitStatus[] = ['pending_payment', 'booked', 'checked_in'];
const SEATED: VisitStatus[] = ['pending_payment', 'booked', 'checked_in', 'completed', 'no_show'];
function ruleOf(date: string): DayRule & { source: CalendarDay['source'] } {
  const s = state();
  const byDate = s.dates[date];
  if (byDate) return { source: 'date', ...byDate };
  const wd = weekdayOf(date);
  const byWeekday = s.weekdays[wd];
  if (byWeekday) return { source: 'weekday', ...byWeekday };
  return { source: 'default', closed: !DEFAULTS[wd].length, slots: DEFAULTS[wd] };
}
const onDay = (date: string) => state().bookings.filter((b) => b.date === date);
/** §3.6: active bookings on the date whose start isn't offered any more. */
const kept = (date: string, slots: Slot[]) => onDay(date).filter((b) => ACTIVE.includes(b.status) && !slots.some((s) => s.start === b.start)).length;

function calendarDay(date: string): CalendarDay {
  const { source, closed, slots } = ruleOf(date);
  const day = onDay(date);
  return {
    date, source, closed,
    slots: slots.map((s) => {
      const booked = day.filter((b) => b.start === s.start && SEATED.includes(b.status)).reduce((n, b) => n + b.visitors, 0);
      return { ...s, booked, remaining: Math.max(0, s.capacity - booked) };
    }),
    keptBookings: kept(date, slots),
    bookings: day.filter((b) => ACTIVE.includes(b.status) && b.bookedAt).length,
  };
}

function overrides(): Overrides {
  const s = state();
  const today = riyadhToday();
  return {
    weekdays: WEEKDAYS.flatMap((weekday) => (s.weekdays[weekday] ? [{ weekday, ...s.weekdays[weekday] }] : [])),
    dates: Object.keys(s.dates).filter((d) => d >= today).sort().map((date) => ({ date, ...s.dates[date]!, keptBookings: kept(date, s.dates[date]!.slots) })),
    defaults: DEFAULTS,
  };
}
const ruleRefused = (lang: string, rule: DayRule) => {
  const errors = dayRuleErrors(rule);
  return errors.length ? invalid(lang, 'slots', errors) : null;
};
const copyRule = (rule: DayRule): DayRule => ({ closed: rule.closed, slots: rule.slots.map(({ start, end, capacity }) => ({ start, end, capacity })) });

// ——— Bookings (§2, §3.4) ———

const animalsOf = (bookingId: string) => state().animals.filter((a) => a.bookingId === bookingId).sort((a, b) => a.registeredAt.localeCompare(b.registeredAt));
/** Once per booking, and lapsed for good when the animal that took it is cancelled (animals.md §3.1). */
const creditTaken = (bookingId: string) => animalsOf(bookingId).some((a) => a.visitFeeCreditHalalas > 0);
const feeCredit = (b: Stored) => (!creditTaken(b.id) && b.feeCreditAvailable && b.feePaid && (b.status === 'checked_in' || b.status === 'completed') ? b.feeHalalas : 0);
function allowedActions(b: Stored): VendorVisitAction[] {
  if (b.status !== 'booked') return [];
  const today = riyadhToday();
  return [
    ...(today === b.date || today === addDays(b.date, 1) ? (['check_in'] as const) : []),
    ...(Date.now() >= Date.parse(b.startsAt) ? (['no_show'] as const) : []),
    'cancel' as const,
  ];
}
const bookingView = (b: Stored, detail = false): VisitBooking => ({
  ...b, feeCreditHalalas: feeCredit(b), allowedActions: allowedActions(b),
  ...(detail && { animals: animalsOf(b.id).map(({ id, number, status, tagNumber, agreedPriceHalalas }) => ({ id, number, status, tagNumber, agreedPriceHalalas })) }),
});
const bookingOf = (id: string) => state().bookings.find((b) => b.id === id);

const REACHED: Record<BookingAction, VisitStatus> = { 'check-in': 'checked_in', 'no-show': 'no_show', cancel: 'cancelled' };
const ACTION_NAME: Record<BookingAction, VendorVisitAction> = { 'check-in': 'check_in', 'no-show': 'no_show', cancel: 'cancel' };

// ——— Animals (animals.md §3.2) ———

const animalView = (a: Animal): VendorAnimal => {
  const b = bookingOf(a.bookingId)!;
  return { ...a, customer: { ...b.customer, phone: b.customer.phone ?? '' }, vendorAllowedActions: a.status === 'reserved' || a.status === 'deposit_paid' ? ['cancel'] : [] };
};

export const mockVisits: VisitsBackend = {
  async settings(token, lang) {
    return (await guard(token, lang)) ?? ok(settingsView(token));
  },
  async saveSettings(token, lang, body) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    const parsed = VisitSettingsWriteSchema.safeParse(body);
    if (!parsed.success) return { ...invalidBody(parsed.error), message: MESSAGES.VALIDATION_FAILED![lang === 'en' ? 1 : 0] };
    state().settings = parsed.data;
    return ok(settingsView(token));
  },
  async overrides(token, lang) {
    return (await guard(token, lang, true)) ?? ok(overrides());
  },
  async setWeekday(token, lang, weekday, rule) {
    const refused = (await guard(token, lang, true)) ?? (WEEKDAYS.includes(weekday) ? null : invalid(lang, 'weekday', ['isIn'])) ?? ruleRefused(lang, rule);
    if (refused) return refused;
    state().weekdays[weekday] = copyRule(rule);
    return ok(overrides());
  },
  async clearWeekday(token, lang, weekday) {
    const refused = (await guard(token, lang, true)) ?? (WEEKDAYS.includes(weekday) ? null : invalid(lang, 'weekday', ['isIn']));
    if (refused) return refused;
    delete state().weekdays[weekday];
    return ok(overrides());
  },
  async setDate(token, lang, date, rule) {
    const today = riyadhToday();
    const inRange = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today && date <= addDays(today, HORIZON);
    const refused = (await guard(token, lang, true)) ?? (inRange ? null : invalid(lang, 'date', ['withinHorizon'])) ?? ruleRefused(lang, rule);
    if (refused) return refused;
    state().dates[date] = copyRule(rule);
    return ok(overrides());
  },
  async clearDate(token, lang, date) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    delete state().dates[date];
    return ok(overrides());
  },
  async calendar(token, lang, from, to) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    const span = spanDays(from, to);
    if (!(span >= 0 && span <= 30)) return invalid(lang, 'to', ['range']);
    return ok({ days: Array.from({ length: span + 1 }, (_, n) => calendarDay(addDays(from, n))) });
  },
  async bookings(token, lang, { from, to, status, cursor }) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    if (cursor !== undefined && !/^\d+$/.test(cursor)) return invalid(lang, 'cursor', ['isPageCursor']);
    const rows = state().bookings
      .filter((b) => b.bookedAt && (!from || b.date >= from) && (!to || b.date <= to) && (!status?.length || status.includes(b.status)))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id))
      .map((b) => bookingView(b));
    const start = cursor ? Number(cursor) : 0;
    return ok({ items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null });
  },
  async booking(token, lang, id) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const b = bookingOf(id);
    return b?.bookedAt ? ok(bookingView(b, true)) : notFound(lang);
  },
  async act(token, lang, id, action, reason) {
    const refused = await guard(token, lang);
    if (refused) return refused;
    const b = bookingOf(id);
    if (!b?.bookedAt) return notFound(lang);
    // A double submit in the reached state changes nothing (§5.3).
    if (b.status === REACHED[action] && (action !== 'cancel' || b.cancelledBy === 'vendor')) return ok(bookingView(b, true));
    if (!allowedActions(b).includes(ACTION_NAME[action])) return fail(lang, 'VISIT_ACTION_NOT_ALLOWED', 409, { status: b.status, action: ACTION_NAME[action] });
    const now = new Date().toISOString();
    if (action === 'check-in') Object.assign(b, { status: 'checked_in', checkedInAt: now });
    if (action === 'no-show') Object.assign(b, { status: 'no_show', noShowAt: now });
    if (action === 'cancel') {
      const text = reason?.trim() ?? '';
      if (text.length < 2 || text.length > 300) return invalid(lang, 'reason', ['length']);
      Object.assign(b, {
        status: 'cancelled', cancelledBy: 'vendor', cancelReason: text, cancelledAt: now,
        refundHalalas: b.feePaid ? b.feeHalalas : 0,
        refundStatus: !b.feePaid ? null : b.paidWith === 'wallet' ? 'refunded' : 'pending',
      });
    }
    return ok(bookingView(b, true));
  },
  async animalProducts(token, lang) {
    return (await guard(token, lang, true)) ?? ok({ items: PRODUCTS });
  },
  async registerAnimal(token, lang, bookingId, body: RegisterAnimal) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    const s = state();
    const b = bookingOf(bookingId);
    if (!b?.bookedAt) return notFound(lang);
    if (b.status !== 'checked_in' && b.status !== 'completed') return fail(lang, 'VISIT_ACTION_NOT_ALLOWED', 409, { status: b.status, action: 'register_animal' });
    const product = PRODUCTS.find((p) => p.id === body.productId);
    const size = product?.sizes.find((z) => z.id === body.sizeId);
    if (!product || !size) return notFound(lang);
    const tag = body.tagNumber.trim();
    if (s.animals.some((a) => a.status !== 'cancelled' && a.tagNumber.toLowerCase() === tag.toLowerCase())) return fail(lang, 'ANIMAL_TAG_TAKEN', 409);
    if (body.depositHalalas > body.agreedPriceHalalas) return fail(lang, 'ANIMAL_DEPOSIT_TOO_HIGH', 422);
    // Capped (A1): deposit + credit never exceeds the agreed price.
    const credit = Math.min(feeCredit(b), body.agreedPriceHalalas - body.depositHalalas);
    const now = new Date().toISOString();
    const noDeposit = body.depositHalalas === 0;
    s.animalSeq += 1;
    const a: Animal = {
      id: uid('5e000000', s.animalSeq), number: `AN-${String(s.animalSeq).padStart(6, '0')}`, status: noDeposit ? 'deposit_paid' : 'reserved', bookingId: b.id,
      vendor: STORE, depositPayment: null,
      product: { id: product.id, nameAr: product.nameAr, nameEn: product.nameEn, imageUrl: null }, size: { ...size },
      tagNumber: tag, weightKg: body.weightKg ?? null, ageMonths: body.ageMonths ?? null,
      photo: body.photoMediaId ? { id: body.photoMediaId, url: `${PHOTO}?animal=${s.animalSeq}` } : null,
      agreedPriceHalalas: body.agreedPriceHalalas, depositHalalas: body.depositHalalas, visitFeeCreditHalalas: credit,
      remainingBeforeFeesHalalas: Math.max(0, body.agreedPriceHalalas - body.depositHalalas - credit),
      depositDueAt: noDeposit ? null : plus(now, DEPOSIT_HOURS * H), depositPaidWith: null, refundStatus: null, occasionRequestId: null, cancelReason: null, cancelNote: null,
      registeredAt: now, depositPaidAt: null, scheduledAt: null, slaughteredAt: null, cancelledAt: null, updatedAt: now, order: null,
    };
    s.animals.push(a);
    return ok(animalView(a), 201);
  },
  async cancelAnimal(token, lang, id, note) {
    const refused = await guard(token, lang, true);
    if (refused) return refused;
    const a = state().animals.find((x) => x.id === id);
    if (!a) return notFound(lang);
    const text = note.trim();
    if (text.length < 3 || text.length > 300) return invalid(lang, 'note', ['length']);
    if (a.status !== 'reserved' && a.status !== 'deposit_paid') return fail(lang, 'ANIMAL_STATUS_CONFLICT', 409, { status: a.status });
    const now = new Date().toISOString();
    Object.assign(a, {
      status: 'cancelled', cancelReason: 'vendor_cancelled', cancelNote: text, cancelledAt: now, updatedAt: now,
      // A paid deposit goes back to its method: the card through the outbox (pending), the wallet at once.
      refundStatus: !a.depositPaidWith || a.depositHalalas === 0 ? null : a.depositPaidWith === 'wallet' ? 'refunded' : 'pending',
    });
    return ok(animalView(a));
  },
};
