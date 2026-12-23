import { CUT_A, CUT_B, dayRow, seasonRow } from './adha-season-test-data.fake';
import { toAdhaCalendarSeason } from './to-adha-calendar-season';

describe('toAdhaCalendarSeason', () => {
  it('answers the days by date with their labels and the slots by start', () => {
    const season = toAdhaCalendarSeason(
      seasonRow({
        days: [
          dayRow('2027-05-17', [
            { id: 'late', startMinute: 780, endMinute: 900, capacity: 5 },
            { id: 'early', startMinute: 420, endMinute: 660, capacity: 9 },
          ]),
          dayRow('2027-05-16', [], { methods: 'pickup', cookingAllowed: true }),
        ],
      }),
    );

    expect(season).toEqual({
      lastBookingDate: '2027-05-15',
      days: [
        {
          date: '2027-05-16',
          label: { ar: 'يوم العيد', en: 'Eid day' },
          hijriDay: 10,
          methods: 'pickup',
          cookingAllowed: true,
          allowedCutIds: [CUT_A, CUT_B],
          slots: [],
        },
        {
          date: '2027-05-17',
          label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
          hijriDay: 11,
          methods: 'both',
          cookingAllowed: false,
          allowedCutIds: [CUT_A, CUT_B],
          slots: [
            { id: 'early', start: '07:00', end: '11:00', capacity: 9 },
            { id: 'late', start: '13:00', end: '15:00', capacity: 5 },
          ],
        },
      ],
    });
  });
});
