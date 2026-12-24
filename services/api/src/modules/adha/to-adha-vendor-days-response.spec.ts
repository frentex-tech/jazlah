import type { CheckoutDay } from '@modules/scheduling';
import { CUT_A, dayRow, seasonRow } from './adha-season-test-data.fake';
import type { AdhaVendorDaysInput } from './adha-vendor-days-input.type';
import { toAdhaVendorDaysResponse } from './to-adha-vendor-days-response';

const MINCED = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const CUTS = [
  { id: CUT_A, name: { ar: 'أرباع', en: 'Quarters' } },
  { id: MINCED, name: { ar: 'مفروم', en: 'Minced' } },
];

function scheduledDay(
  date: string,
  reason: CheckoutDay['reason'],
  remaining: Record<string, number>,
): CheckoutDay {
  return {
    date,
    isAvailable: reason === null,
    reason,
    window: null,
    label: null,
    hijriDay: null,
    slots: Object.entries(remaining).map(([id, left]) => ({
      id,
      start: '07:00',
      end: '11:00',
      capacity: 30,
      remaining: left,
      isAvailable: left > 0,
    })),
  };
}

function input(
  changes: Partial<AdhaVendorDaysInput> = {},
): AdhaVendorDaysInput {
  return {
    // slot-1 07:00–11:00 capacity 30, slot-2 13:00–17:00 capacity 20.
    season: seasonRow({ isActive: true }),
    // In `direct`: after early booking, before lastBookingDate.
    now: new Date('2027-05-10T09:00:00.000Z'),
    vendorId: 'v1',
    scheduled: new Map([
      [
        '2027-05-16',
        scheduledDay('2027-05-16', null, { 'slot-1': 0, 'slot-2': 12 }),
      ],
    ]),
    cuts: CUTS,
    ...changes,
  };
}

describe('toAdhaVendorDaysResponse', () => {
  it('answers each slot’s remaining for the vendor and sums the day', () => {
    const response = toAdhaVendorDaysResponse(input());

    expect(response).toMatchObject({ vendorId: 'v1', phase: 'direct' });
    expect(response.days[0]).toMatchObject({
      date: '2027-05-16',
      label: { ar: 'يوم العيد', en: 'Eid day' },
      hijriDay: 10,
      methods: 'both',
      cookingAllowed: false,
      capacity: 50,
      remaining: 12,
      isAvailable: true,
    });
    expect(response.days[0].slots).toEqual([
      {
        id: 'slot-1',
        start: '07:00',
        end: '11:00',
        capacity: 30,
        remaining: 0,
        isAvailable: false,
      },
      {
        id: 'slot-2',
        start: '13:00',
        end: '17:00',
        capacity: 20,
        remaining: 12,
        isAvailable: true,
      },
    ]);
  });

  it('never answers a remaining below 0', () => {
    const response = toAdhaVendorDaysResponse(
      input({
        scheduled: new Map([
          [
            '2027-05-16',
            scheduledDay('2027-05-16', 'FULL', { 'slot-1': -3, 'slot-2': 0 }),
          ],
        ]),
      }),
    );

    expect(response.days[0]).toMatchObject({
      remaining: 0,
      isAvailable: false,
    });
    expect(response.days[0].slots.map((slot) => slot.remaining)).toEqual([
      0, 0,
    ]);
  });

  it('closes every day while the phase is closed', () => {
    const response = toAdhaVendorDaysResponse(
      input({ now: new Date('2027-04-20T09:00:00.000Z') }),
    );

    expect(response.phase).toBe('closed');
    expect(response.days[0]).toMatchObject({
      remaining: 12,
      isAvailable: false,
    });
  });

  it('closes a day past its cut-off, and one scheduling did not decide', () => {
    const season = seasonRow({
      isActive: true,
      days: [
        dayRow('2027-05-16', [
          { id: 'slot-1', startMinute: 420, endMinute: 660, capacity: 30 },
        ]),
        dayRow('2027-05-17', [
          { id: 'slot-3', startMinute: 480, endMinute: 840, capacity: 40 },
        ]),
      ],
    });
    const response = toAdhaVendorDaysResponse(
      input({
        season,
        scheduled: new Map([
          [
            '2027-05-16',
            scheduledDay('2027-05-16', 'PAST_CUTOFF', { 'slot-1': 30 }),
          ],
        ]),
      }),
    );

    expect(
      response.days.map((day) => [day.date, day.remaining, day.isAvailable]),
    ).toEqual([
      ['2027-05-16', 30, false],
      ['2027-05-17', 0, false],
    ]);
  });

  it('marks each offered cut available or not by the day’s allowed cuts', () => {
    const season = seasonRow({
      isActive: true,
      days: [
        dayRow(
          '2027-05-16',
          [{ id: 'slot-1', startMinute: 420, endMinute: 660, capacity: 30 }],
          { allowedCutIds: [CUT_A] },
        ),
      ],
    });

    expect(toAdhaVendorDaysResponse(input({ season })).days[0].cuts).toEqual([
      {
        cutId: CUT_A,
        name: CUTS[0].name,
        available: true,
        unavailableReason: null,
      },
      {
        cutId: MINCED,
        name: CUTS[1].name,
        available: false,
        unavailableReason: {
          ar: 'هذا التقطيع غير متاح في هذا اليوم',
          en: 'This cut is not available on this day',
        },
      },
    ]);
  });
});
