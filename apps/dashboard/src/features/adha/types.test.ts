import assert from 'node:assert/strict';
import { seasonIssues } from './rules.mock.ts';
import { bodyOf, draftOf, EMPTY, errorKey, phaseKey, type Season } from './types.ts';

// §2.1's season, one day.
const season: Season = {
  id: '6f1c2a8e-3b4d-4e5f-9a0b-1c2d3e4f5a6b', hijriYear: 1448, isActive: false, phase: 'closed',
  bookingOpensAt: '2027-04-25T21:00:00.000Z', earlyBookingEndsAt: '2027-05-05T20:59:59.000Z', lastBookingDate: '2027-05-15', eidDate: '2027-05-16', cancelUntilHoursBefore: 48,
  days: [{ date: '2027-05-16', label: { ar: 'يوم العيد', en: 'Eid day' }, hijriDay: 10, methods: 'both', cookingAllowed: false,
    allowedCuts: [{ id: '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21', name: { ar: 'أرباع', en: 'Quarters' } }],
    slots: [{ id: 'a1b2c3d4-0000-4000-8000-000000000001', start: '07:00', end: '11:00', capacity: 30 }], capacity: 30 }],
  updatedAt: '2026-12-23T12:00:00.000Z', updatedBy: { id: 'c0ffee00-1111-4222-8333-444455556666', name: 'سارة' },
};

// The form round-trips to §2.2's body: Riyadh days to the contract's instants.
const draft = draftOf(season);
assert.equal(draft.bookingOpensOn, '2027-04-26');
assert.equal(draft.earlyEndsOn, '2027-05-05');
const sent = bodyOf({ ...draft }, null);
assert.ok('body' in sent);
assert.equal(sent.body.bookingOpensAt, '2027-04-25T21:00:00.000Z');
assert.equal(sent.body.earlyBookingEndsAt, '2027-05-05T20:59:59.000Z');
assert.deepEqual(sent.body.days[0], { date: '2027-05-16', methods: 'both', cookingAllowed: false, allowedCutIds: ['0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21'], slots: [{ start: '07:00', end: '11:00', capacity: 30 }] });
// A saved instant that is not midnight stays when its day is unchanged.
const odd = bodyOf(draftOf({ ...season, bookingOpensAt: '2027-04-26T06:00:00.000Z' }), { ...season, bookingOpensAt: '2027-04-26T06:00:00.000Z' });
assert.ok('body' in odd && odd.body.bookingOpensAt === '2027-04-26T06:00:00.000Z');
const noEarly = bodyOf({ ...draft, earlyEndsOn: '' }, season);
assert.ok('body' in noEarly && noEarly.body.earlyBookingEndsAt === null);

// What the form refuses before a PUT, on the API's paths.
const bad = bodyOf({ ...draft, hijriYear: '1439', days: [{ ...draft.days[0]!, slots: [{ start: '7:00', end: '11:00', capacity: '0' }, { start: '12:00', end: '13:00', capacity: '' }] }] }, null);
assert.deepEqual('errors' in bad && bad.errors, { hijriYear: 'min', 'days.0.slots.0.start': 'isTimeOfDay', 'days.0.slots.0.capacity': 'min', 'days.0.slots.1.capacity': 'isInt' });
const empty = bodyOf(EMPTY, null);
assert.deepEqual('errors' in empty && Object.keys(empty.errors), ['hijriYear', 'bookingOpensAt', 'lastBookingDate', 'eidDate']);

assert.equal(errorKey('days.0.slots.1.capacity', 'too_small'), 'capacity');
assert.equal(errorKey('days.0.slots.1', 'overlaps'), 'overlaps');
assert.equal(errorKey('days.2.allowedCutIds', 'isNotRepeated'), 'repeatedCut');
assert.equal(errorKey('days.2.date', 'isNotRepeated'), 'repeatedDay');
assert.equal(errorKey('days.0.allowedCutIds', 'too_small'), 'cuts');
assert.equal(errorKey('lastBookingDate', 'afterLastDay'), 'afterLastDay');
assert.equal(errorKey('eidDate', 'invalid_format'), 'date');
assert.equal(errorKey('days.0.slots.0.end', 'invalid_format'), 'time');
assert.equal(errorKey('x', 'y'), 'invalid');

// §2.3's client lines.
assert.equal(phaseKey(season), 'inactive');
assert.equal(phaseKey({ ...season, isActive: true }, Date.parse('2027-04-01T00:00:00Z')), 'opens');
assert.equal(phaseKey({ ...season, isActive: true }, Date.parse('2027-06-01T00:00:00Z')), 'ended');
assert.equal(phaseKey({ ...season, isActive: true, phase: 'early' }), 'early');

// The mock's §2.2 cross-field rules.
const cuts = ['0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21'];
const ok = { ...sent.body };
assert.deepEqual(seasonIssues(ok, { today: '2026-12-23', savedDates: [], cutIds: cuts }), []);
assert.deepEqual(seasonIssues({ ...ok, lastBookingDate: '2027-05-20' }, { today: '2026-12-23', savedDates: [], cutIds: cuts }).map((i) => `${i.field}:${i.constraints[0]}`), ['lastBookingDate:afterLastDay']);
assert.deepEqual(
  seasonIssues({ ...ok, earlyBookingEndsAt: '2027-04-01T00:00:00.000Z', days: [
    { ...ok.days[0]!, allowedCutIds: [cuts[0]!, cuts[0]!], slots: [{ start: '07:00', end: '11:00' }, { start: '10:00', end: '12:00' }, { start: '13:00', end: '13:00' }] },
    { ...ok.days[0]!, date: '2027-05-21' },
  ] }, { today: '2026-12-23', savedDates: [], cutIds: cuts }).map((i) => `${i.field}:${i.constraints[0]}`),
  ['earlyBookingEndsAt:beforeBookingOpens', 'days.0.allowedCutIds:isNotRepeated', 'days.0.slots.0:overlaps', 'days.0.slots.1:overlaps', 'days.0.slots.2.end:endBeforeStart', 'days.1.date:outsideEidDays'],
);
assert.deepEqual(seasonIssues(ok, { today: '2027-05-17', savedDates: [], cutIds: cuts }).map((i) => i.constraints[0]), ['notPast']);
assert.deepEqual(seasonIssues(ok, { today: '2027-05-17', savedDates: ['2027-05-16'], cutIds: cuts }), []);
console.log('adha: ok');
