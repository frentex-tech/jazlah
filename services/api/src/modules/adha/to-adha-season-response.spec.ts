import { CUT_A, CUT_B, dayRow, seasonRow } from './adha-season-test-data.fake';
import { toAdhaSeasonResponse } from './to-adha-season-response';
import { toPublicAdhaSeasonResponse } from './to-public-adha-season-response';

const names = new Map([
  [CUT_A, { ar: 'أرباع', en: 'Quarters' }],
  [CUT_B, { ar: 'تفصيل ثلاجة', en: 'Fridge cut' }],
]);
const row = seasonRow({
  isActive: true,
  days: [
    dayRow(
      '2027-05-17',
      [{ id: 'c', startMinute: 480, endMinute: 840, capacity: 40 }],
      { allowedCutIds: [CUT_B, 'gone', CUT_A], methods: 'delivery' },
    ),
    dayRow('2027-05-16', [
      { id: 'b', startMinute: 780, endMinute: 1020, capacity: 20 },
      { id: 'a', startMinute: 420, endMinute: 660, capacity: 30 },
    ]),
  ],
});
const NOW = new Date('2027-05-01T09:00:00.000Z');

describe('toAdhaSeasonResponse', () => {
  it('sorts days and slots, sums capacities, labels days and keeps the cuts’ saved order', () => {
    const answer = toAdhaSeasonResponse(row, names, 'سارة', NOW);
    expect(answer.phase).toBe('early');
    expect(answer.lastBookingDate).toBe('2027-05-15');
    expect(answer.updatedBy).toEqual({ id: row.updatedById, name: 'سارة' });
    expect(
      answer.days.map((day) => [day.date, day.hijriDay, day.capacity]),
    ).toEqual([
      ['2027-05-16', 10, 50],
      ['2027-05-17', 11, 40],
    ]);
    expect(answer.days[0].slots).toEqual([
      { id: 'a', start: '07:00', end: '11:00', capacity: 30 },
      { id: 'b', start: '13:00', end: '17:00', capacity: 20 },
    ]);
    expect(answer.days[1].allowedCuts).toEqual([
      { id: CUT_B, name: { ar: 'تفصيل ثلاجة', en: 'Fridge cut' } },
      { id: CUT_A, name: { ar: 'أرباع', en: 'Quarters' } },
    ]);
  });
});

describe('toPublicAdhaSeasonResponse', () => {
  it('shows days and slot times without ids, capacity or cuts', () => {
    const answer = toPublicAdhaSeasonResponse(row, NOW);
    expect(answer.days[0]).toEqual({
      date: '2027-05-16',
      label: { ar: 'يوم العيد', en: 'Eid day' },
      hijriDay: 10,
      methods: 'both',
      cookingAllowed: false,
      slots: [
        { start: '07:00', end: '11:00' },
        { start: '13:00', end: '17:00' },
      ],
    });
    expect(Object.keys(answer)).not.toContain('id');
  });
});
