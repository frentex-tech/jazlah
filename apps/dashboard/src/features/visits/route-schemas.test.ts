import assert from 'node:assert/strict';
import { BookingListQuerySchema, CalendarQuerySchema, dayRuleErrors, DayRuleSchema, VisitSettingsWriteSchema } from './route-schemas.ts';

const slot = (start: string, end: string, capacity = 20) => ({ start, end, capacity });
const open = (...slots: ReturnType<typeof slot>[]) => ({ closed: false, slots });

// visits.md §3.6: a valid set, a closed day.
assert.deepEqual(dayRuleErrors(open(slot('09:00', '12:00'), slot('16:00', '19:00'))), []);
assert.deepEqual(dayRuleErrors(open(slot('08:15', '08:30', 1), slot('08:30', '08:45', 500))), [], 'touching slots are fine');
assert.deepEqual(dayRuleErrors({ closed: true, slots: [] }), []);
assert.ok(DayRuleSchema.safeParse(open(slot('09:00', '12:00'))).success);

// Each refusal.
assert.deepEqual(dayRuleErrors({ closed: true, slots: [slot('09:00', '12:00')] }), ['closedHasSlots']);
assert.deepEqual(dayRuleErrors({ closed: false, slots: [] }), ['openWithoutSlots']);
assert.deepEqual(dayRuleErrors(open(...Array.from({ length: 9 }, (_, i) => slot(`${String(i + 10)}:00`, `${String(i + 10)}:30`)))), ['maxSlots']);
assert.deepEqual(dayRuleErrors(open(slot('12:00', '09:00'))), ['startBeforeEnd']);
assert.deepEqual(dayRuleErrors(open(slot('09:00', '09:00'))), ['startBeforeEnd']);
assert.deepEqual(dayRuleErrors(open(slot('09:10', '12:00'))), ['quarterHour']);
assert.deepEqual(dayRuleErrors(open(slot('09:00', '12:00'), slot('11:00', '13:00'))), ['noOverlap']);
assert.deepEqual(dayRuleErrors(open(slot('16:00', '19:00'), slot('09:00', '12:00'))), ['inOrder']);
assert.deepEqual(dayRuleErrors(open(slot('09:00', '12:00', 0))), ['capacity']);
assert.deepEqual(dayRuleErrors(open(slot('09:00', '12:00', 501))), ['capacity']);
assert.deepEqual(dayRuleErrors(open(slot('09:00', '12:00', 2.5))), ['capacity']);
assert.deepEqual(dayRuleErrors(open(slot('9:00', '24:00'))), ['timeFormat']);
// Every refusal lands on `slots`.
const bad = DayRuleSchema.safeParse(open(slot('12:00', '09:10', 0)));
assert.ok(!bad.success);
assert.deepEqual(bad.error.issues.map((i) => [i.path.join('.'), i.message]), [['slots', 'capacity'], ['slots', 'quarterHour'], ['slots', 'startBeforeEnd']]);

// Settings ranges (§5.3, §8).
const settings = { visitFeeHalalas: 5000, feeCreditAvailable: true, farm: { latitude: 24.7136, longitude: 46.6753, address: ' مزرعة الخير ' } };
assert.equal(VisitSettingsWriteSchema.parse(settings).farm?.address, 'مزرعة الخير');
assert.ok(VisitSettingsWriteSchema.safeParse({ ...settings, farm: null }).success);
assert.ok(VisitSettingsWriteSchema.safeParse({ ...settings, visitFeeHalalas: 0 }).success);
assert.ok(VisitSettingsWriteSchema.safeParse({ ...settings, visitFeeHalalas: 100_000 }).success);
const fieldOf = (body: unknown) => {
  const r = VisitSettingsWriteSchema.safeParse(body);
  return r.success ? null : r.error.issues.map((i) => i.path.join('.'));
};
assert.deepEqual(fieldOf({ ...settings, visitFeeHalalas: 100_001 }), ['visitFeeHalalas']);
assert.deepEqual(fieldOf({ ...settings, visitFeeHalalas: -1 }), ['visitFeeHalalas']);
assert.deepEqual(fieldOf({ ...settings, visitFeeHalalas: 50.5 }), ['visitFeeHalalas']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, latitude: 15.9 } }), ['farm.latitude']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, latitude: 33.1 } }), ['farm.latitude']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, longitude: 33.9 } }), ['farm.longitude']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, longitude: 56.1 } }), ['farm.longitude']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, address: ' x ' } }), ['farm.address']);
assert.deepEqual(fieldOf({ ...settings, farm: { ...settings.farm, address: 'x'.repeat(201) } }), ['farm.address']);
assert.deepEqual(fieldOf({ visitFeeHalalas: 5000, feeCreditAvailable: true }), ['farm'], 'farm is required (null allowed)');

// Queries.
assert.ok(CalendarQuerySchema.safeParse({ from: '2027-01-01', to: '2027-01-31' }).success, '31 days');
assert.ok(!CalendarQuerySchema.safeParse({ from: '2027-01-01', to: '2027-02-01' }).success, '32 days');
assert.ok(!CalendarQuerySchema.safeParse({ from: '2027-01-02', to: '2027-01-01' }).success);
assert.deepEqual(BookingListQuerySchema.parse({ status: 'booked,no_show' }).status, ['booked', 'no_show']);
assert.ok(!BookingListQuerySchema.safeParse({ status: 'booked,expired' }).success, 'the vendor never sees expired');
assert.ok(!BookingListQuerySchema.safeParse({ from: '2027-01-01', to: '2027-02-02' }).success);
