import {
  dayInput,
  dayRow,
  seasonInput,
  seasonRow,
} from './adha-season-test-data.fake';
import { planAdhaSlots } from './plan-adha-slots';

describe('planAdhaSlots', () => {
  it('plans nothing on the first save', () => {
    expect(planAdhaSlots(null, seasonInput())).toEqual({
      kept: [],
      dropped: [],
    });
  });

  it('keeps a slot with the same date and start, whatever its end and capacity, and drops the rest', () => {
    const plan = planAdhaSlots(
      seasonRow(),
      seasonInput({
        days: [
          dayInput('2027-05-16', {
            slots: [
              { start: '07:00', end: '12:00', capacity: 35 },
              { start: '14:00', end: '17:00', capacity: 20 },
            ],
          }),
        ],
      }),
    );
    expect(plan).toEqual({
      kept: [
        { id: 'slot-1', date: '2027-05-16', start: '07:00', capacity: 35 },
      ],
      dropped: [
        { id: 'slot-2', date: '2027-05-16', start: '13:00', capacity: 20 },
      ],
    });
  });

  it('drops every slot of a day left out, and never keeps a slot across days', () => {
    const saved = seasonRow({
      days: [
        dayRow('2027-05-16', [
          { id: 'eid', startMinute: 420, endMinute: 660, capacity: 30 },
        ]),
        dayRow('2027-05-17', [
          { id: 'tashreeq', startMinute: 480, endMinute: 840, capacity: 40 },
        ]),
      ],
    });
    const plan = planAdhaSlots(
      saved,
      seasonInput({
        days: [
          dayInput('2027-05-18', {
            slots: [{ start: '07:00', end: '11:00', capacity: 30 }],
          }),
        ],
      }),
    );
    expect(plan.kept).toEqual([]);
    expect(plan.dropped.map((slot) => slot.id)).toEqual(['eid', 'tashreeq']);
  });
});
