import type { AdhaSeasonCheckContext } from './adha-season-check-context.type';
import {
  CUT_A,
  CUT_B,
  dayInput,
  seasonInput,
} from './adha-season-test-data.fake';
import { checkAdhaSeason } from './check-adha-season';

const context: AdhaSeasonCheckContext = {
  today: '2027-04-01',
  savedDates: new Set(),
  activeCutIds: new Set([CUT_A, CUT_B]),
};
const check = (
  changes: Parameters<typeof seasonInput>[0],
  ctx: Partial<AdhaSeasonCheckContext> = {},
) => checkAdhaSeason(seasonInput(changes), { ...context, ...ctx });

describe('checkAdhaSeason', () => {
  it('passes the contract example, and a season without days', () => {
    expect(check({})).toEqual([]);
    expect(check({ days: [], lastBookingDate: '2027-05-30' })).toEqual([]);
  });

  it('keeps booking within the end of lastBookingDate in Riyadh (afterLastBookingDate)', () => {
    expect(check({ earlyBookingEndsAt: '2027-05-15T20:59:59.999Z' })).toEqual(
      [],
    );
    expect(check({ earlyBookingEndsAt: '2027-05-15T21:00:00.000Z' })).toEqual([
      { field: 'earlyBookingEndsAt', constraints: ['afterLastBookingDate'] },
    ]);
    expect(
      check({
        bookingOpensAt: '2027-05-15T21:00:00.000Z',
        earlyBookingEndsAt: null,
      }),
    ).toEqual([
      { field: 'bookingOpensAt', constraints: ['afterLastBookingDate'] },
    ]);
  });

  it('refuses an early booking end before booking opens (beforeBookingOpens)', () => {
    expect(check({ earlyBookingEndsAt: '2027-04-25T21:00:00.000Z' })).toEqual(
      [],
    );
    expect(check({ earlyBookingEndsAt: '2027-04-25T20:59:59.999Z' })).toEqual([
      { field: 'earlyBookingEndsAt', constraints: ['beforeBookingOpens'] },
    ]);
  });

  it('refuses a lastBookingDate after the last day (afterLastDay)', () => {
    expect(check({ lastBookingDate: '2027-05-16' })).toEqual([]);
    expect(check({ lastBookingDate: '2027-05-17' })).toEqual([
      { field: 'lastBookingDate', constraints: ['afterLastDay'] },
    ]);
  });

  it('keeps days from eidDate to eidDate + 3 (outsideEidDays)', () => {
    expect(
      check({
        lastBookingDate: '2027-05-14',
        days: [
          dayInput('2027-05-19'),
          dayInput('2027-05-15'),
          dayInput('2027-05-20'),
        ],
      }),
    ).toEqual([
      { field: 'days.1.date', constraints: ['outsideEidDays'] },
      { field: 'days.2.date', constraints: ['outsideEidDays'] },
    ]);
  });

  it('refuses a repeated day on its second mention (isNotRepeated)', () => {
    expect(
      check({ days: [dayInput('2027-05-16'), dayInput('2027-05-16')] }),
    ).toEqual([{ field: 'days.1.date', constraints: ['isNotRepeated'] }]);
  });

  it('refuses a new day in the past, sparing one already saved (notPast)', () => {
    const days = [dayInput('2027-05-16'), dayInput('2027-05-17')];
    expect(check({ days }, { today: '2027-05-17' })).toEqual([
      { field: 'days.0.date', constraints: ['notPast'] },
    ]);
    expect(
      check(
        { days },
        { today: '2027-05-17', savedDates: new Set(['2027-05-16']) },
      ),
    ).toEqual([]);
  });

  it('refuses a repeated or unknown cut (isNotRepeated, unknownCut)', () => {
    expect(
      check({
        days: [dayInput('2027-05-16', { allowedCutIds: [CUT_A, CUT_A] })],
      }),
    ).toEqual([
      { field: 'days.0.allowedCutIds', constraints: ['isNotRepeated'] },
    ]);
    expect(
      check(
        { days: [dayInput('2027-05-16')] },
        { activeCutIds: new Set([CUT_A]) },
      ),
    ).toEqual([{ field: 'days.0.allowedCutIds', constraints: ['unknownCut'] }]);
  });

  it('refuses a slot ending before or at its start (endBeforeStart)', () => {
    for (const end of ['07:00', '06:59'])
      expect(
        check({
          days: [
            dayInput('2027-05-16', {
              slots: [{ start: '07:00', end, capacity: 5 }],
            }),
          ],
        }),
      ).toEqual([
        { field: 'days.0.slots.0.end', constraints: ['endBeforeStart'] },
      ]);
  });

  it('refuses overlapping slots of one day, allowing touching ones (overlaps)', () => {
    const slots = (second: { start: string; end: string }) => ({
      days: [
        dayInput('2027-05-16', {
          slots: [
            { start: '07:00', end: '11:00', capacity: 5 },
            { ...second, capacity: 5 },
          ],
        }),
      ],
    });
    expect(check(slots({ start: '11:00', end: '13:00' }))).toEqual([]);
    expect(check(slots({ start: '10:59', end: '13:00' }))).toEqual([
      { field: 'days.0.slots.1', constraints: ['overlaps'] },
    ]);
    expect(check(slots({ start: '07:00', end: '08:00' }))).toEqual([
      { field: 'days.0.slots.1', constraints: ['overlaps'] },
    ]);
    expect(check(slots({ start: '06:00', end: '12:00' }))).toEqual([
      { field: 'days.0.slots.1', constraints: ['overlaps'] },
    ]);
  });

  it('collects several constraints of one field', () => {
    expect(
      check(
        { lastBookingDate: '2027-05-14', days: [dayInput('2027-05-15')] },
        { today: '2027-05-16' },
      ),
    ).toEqual([
      { field: 'days.0.date', constraints: ['outsideEidDays', 'notPast'] },
    ]);
  });

  it('checks the rules beside the fields the DTO refused, skipping only the rules reading them (QA ADH-F5)', () => {
    const body = seasonInput({
      lastBookingDate: 'soon',
      days: [
        dayInput('2027-05-21', {
          slots: [
            { start: '07:00', end: '11:00', capacity: 5 },
            { start: '10:00', end: '12:00', capacity: 0 },
            { start: 'x', end: '09:00', capacity: 5 },
          ],
        }),
      ],
    });

    expect(
      check(body, {
        invalidFields: [
          'lastBookingDate',
          'days.0.slots.1.capacity',
          'days.0.slots.2.start',
        ],
      }),
    ).toEqual([
      { field: 'days.0.date', constraints: ['outsideEidDays'] },
      { field: 'days.0.slots.1', constraints: ['overlaps'] },
    ]);
  });

  it('skips every day rule when days itself was refused', () => {
    expect(
      check({ days: 'none' as unknown as [] }, { invalidFields: ['days'] }),
    ).toEqual([]);
  });
});
