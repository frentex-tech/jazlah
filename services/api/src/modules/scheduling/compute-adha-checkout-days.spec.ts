import { adhaRules, CUT_B, seasonDay } from './adha-day-rules.fake';
import { adhaDemandOf } from './adha-demand-of';
import { computeAdhaCheckoutDays } from './compute-adha-checkout-days';

describe('computeAdhaCheckoutDays', () => {
  it('answers the season days with their name and slots, each slot’s remaining for the vendor, the window first start to last end', () => {
    const days = computeAdhaCheckoutDays(
      adhaRules({
        booked: new Map([
          ['2027-05-16-am', 30],
          ['2027-05-16-pm', 8],
        ]),
      }),
    );

    expect(days).toEqual([
      {
        date: '2027-05-16',
        isAvailable: true,
        reason: null,
        window: { start: '07:00', end: '17:00' },
        label: { ar: 'يوم العيد', en: 'Eid day' },
        hijriDay: 10,
        slots: [
          {
            id: '2027-05-16-am',
            start: '07:00',
            end: '11:00',
            capacity: 30,
            remaining: 0,
            isAvailable: false,
          },
          {
            id: '2027-05-16-pm',
            start: '13:00',
            end: '17:00',
            capacity: 20,
            remaining: 12,
            isAvailable: true,
          },
        ],
      },
    ]);
  });

  it('counts per vendor in carcasses: a slot needs the cart’s whole quantity left, never below 0', () => {
    const rules = adhaRules({
      booked: new Map([
        ['2027-05-16-am', 29],
        ['2027-05-16-pm', 25],
      ]),
    });

    const one = computeAdhaCheckoutDays(rules)[0];
    const two = computeAdhaCheckoutDays({
      ...rules,
      demand: { ...rules.demand, carcasses: 2 },
    })[0];

    expect(
      one?.slots?.map((slot) => [slot.remaining, slot.isAvailable]),
    ).toEqual([
      [1, true],
      [0, false],
    ]);
    expect(one?.isAvailable).toBe(true);
    expect(two).toMatchObject({
      isAvailable: false,
      reason: 'FULL',
      window: null,
    });
    expect(two?.slots).toHaveLength(2);
  });

  it('leaves out the days whose methods exclude the method', () => {
    const rules = adhaRules({
      method: 'pickup',
      season: {
        lastBookingDate: '2027-05-15',
        days: [
          seasonDay('2027-05-16', { methods: 'delivery' }),
          seasonDay('2027-05-17', { methods: 'pickup' }),
          seasonDay('2027-05-18'),
        ],
      },
    });

    expect(computeAdhaCheckoutDays(rules).map((day) => day.date)).toEqual([
      '2027-05-17',
      '2027-05-18',
    ]);
  });

  it('applies cutoffs.adha: lead days, one more after its time (12:00 still counts, 12:01 does not)', () => {
    const season = {
      lastBookingDate: '2027-05-20',
      days: [seasonDay('2027-05-11'), seasonDay('2027-05-12')],
    };
    const reasons = (minuteOfDay: number) =>
      computeAdhaCheckoutDays(
        adhaRules({
          season,
          minuteOfDay,
          cutoff: { time: '12:00', leadDays: 1 },
        }),
      ).map((day) => day.reason);

    expect(reasons(720)).toEqual([null, null]);
    expect(reasons(721)).toEqual(['PAST_CUTOFF', null]);
  });

  it('is PAST_CUTOFF for every day once today is past lastBookingDate, except for a reschedule', () => {
    const rules = adhaRules({ today: '2027-05-16' });

    expect(computeAdhaCheckoutDays(rules)[0]?.reason).toBe('PAST_CUTOFF');
    expect(
      computeAdhaCheckoutDays({
        ...rules,
        demand: { carcasses: 1, lines: [], rescheduling: true },
      })[0]?.reason,
    ).toBeNull();
  });

  it('is CUT_NOT_ALLOWED for a line’s cut the day does not allow, then COOKING_NOT_ALLOWED for a cooked line without cooking', () => {
    const cut = adhaRules({
      demand: {
        carcasses: 1,
        lines: [{ lineId: 'l1', cuttingStyleId: CUT_B, cooked: true }],
        rescheduling: false,
      },
    });
    const cooked = adhaRules({
      demand: {
        carcasses: 1,
        lines: [{ lineId: 'l1', cuttingStyleId: null, cooked: true }],
        rescheduling: false,
      },
    });

    expect(computeAdhaCheckoutDays(cut)[0]?.reason).toBe('CUT_NOT_ALLOWED');
    expect(computeAdhaCheckoutDays(cooked)[0]?.reason).toBe(
      'COOKING_NOT_ALLOWED',
    );
    expect(
      computeAdhaCheckoutDays({
        ...cooked,
        season: {
          ...cooked.season,
          days: [seasonDay('2027-05-16', { cookingAllowed: true })],
        },
      })[0]?.reason,
    ).toBeNull();
  });
});

describe('adhaDemandOf', () => {
  it('sums the Adha lines’ quantities as carcasses and keeps their cut and cooking, other lines left out', () => {
    expect(
      adhaDemandOf([
        {
          id: 'l1',
          orderType: 'adha',
          cuttingStyleId: 'c1',
          cookDishId: null,
          quantity: 2,
        },
        {
          id: 'l2',
          orderType: 'adha',
          cuttingStyleId: 'c2',
          cookDishId: 'd1',
          quantity: 1,
        },
        {
          id: 'l3',
          orderType: 'ready_meat',
          cuttingStyleId: null,
          cookDishId: null,
          quantity: 5,
        },
      ]),
    ).toEqual({
      carcasses: 3,
      lines: [
        { lineId: 'l1', cuttingStyleId: 'c1', cooked: false },
        { lineId: 'l2', cuttingStyleId: 'c2', cooked: true },
      ],
      rescheduling: false,
    });
  });
});
