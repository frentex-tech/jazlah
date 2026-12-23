import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { adhaRules, CUT_A, CUT_B, seasonDay } from './adha-day-rules.fake';
import type { AdhaDayRules } from './adha-day-rules.type';
import { assertAdhaSlotAvailable } from './assert-adha-slot-available';

const DAY = '2027-05-16';
const PM = `${DAY}-pm`;

const refusalOf = (
  rules: AdhaDayRules | null,
  date: string,
  slotId: string | null,
): AppError | null => {
  try {
    assertAdhaSlotAvailable(rules, date, slotId);
    return null;
  } catch (error) {
    if (error instanceof AppError) return error;
    throw error;
  }
};

describe('assertAdhaSlotAvailable', () => {
  it('answers the day with the slot’s window', () => {
    expect(assertAdhaSlotAvailable(adhaRules(), DAY, PM)).toMatchObject({
      date: DAY,
      isAvailable: true,
      reason: null,
      window: { start: '13:00', end: '17:00' },
    });
  });

  it('is DAY_NOT_AVAILABLE NOT_SEASON_DAY without a season or for another day', () => {
    for (const error of [
      refusalOf(null, DAY, PM),
      refusalOf(adhaRules(), '2027-05-20', PM),
    ]) {
      expect(error).toMatchObject({
        code: ErrorCode.DAY_NOT_AVAILABLE,
        details: { reason: 'NOT_SEASON_DAY' },
      });
    }
  });

  it('is FULFILMENT_NOT_SUPPORTED when the day’s methods exclude the method', () => {
    const rules = adhaRules({
      season: {
        lastBookingDate: '2027-05-15',
        days: [seasonDay(DAY, { methods: 'pickup' })],
      },
    });

    expect(refusalOf(rules, DAY, PM)?.code).toBe(
      ErrorCode.FULFILMENT_NOT_SUPPORTED,
    );
  });

  it('is DAY_NOT_AVAILABLE PAST_CUTOFF past the cut-off', () => {
    expect(
      refusalOf(adhaRules({ cutoff: { time: null, leadDays: 7 } }), DAY, PM),
    ).toMatchObject({
      code: ErrorCode.DAY_NOT_AVAILABLE,
      details: { reason: 'PAST_CUTOFF' },
    });
  });

  it('is ADHA_CUT_NOT_ALLOWED and ADHA_COOKING_NOT_ALLOWED with the lines', () => {
    const lines = (cuttingStyleId: string, cooked: boolean) =>
      adhaRules({
        demand: {
          carcasses: 2,
          lines: [
            { lineId: 'l1', cuttingStyleId: CUT_A, cooked: false },
            { lineId: 'l2', cuttingStyleId, cooked },
          ],
          rescheduling: false,
        },
      });

    expect(refusalOf(lines(CUT_B, false), DAY, PM)).toMatchObject({
      code: ErrorCode.ADHA_CUT_NOT_ALLOWED,
      details: { date: DAY, lineIds: ['l2'], allowedCutIds: [CUT_A] },
    });
    expect(refusalOf(lines(CUT_A, true), DAY, PM)).toMatchObject({
      code: ErrorCode.ADHA_COOKING_NOT_ALLOWED,
      details: { date: DAY, lineIds: ['l2'] },
    });
  });

  it('is ADHA_SLOT_REQUIRED without a slot, or with one of another day', () => {
    expect(refusalOf(adhaRules(), DAY, null)).toMatchObject({
      code: ErrorCode.ADHA_SLOT_REQUIRED,
      details: { reason: 'missing' },
    });
    expect(refusalOf(adhaRules(), DAY, '2027-05-17-pm')).toMatchObject({
      code: ErrorCode.ADHA_SLOT_REQUIRED,
      details: { reason: 'notOnDate' },
    });
  });

  it('is DAY_FULL with the slot and its remaining when fewer carcasses are left than the cart’s', () => {
    const rules = adhaRules({
      booked: new Map([[PM, 19]]),
      demand: { carcasses: 2, lines: [], rescheduling: false },
    });

    expect(refusalOf(rules, DAY, PM)).toMatchObject({
      code: ErrorCode.DAY_FULL,
      details: { slotId: PM, remaining: 1 },
    });
    expect(
      refusalOf(
        { ...rules, demand: { ...rules.demand, carcasses: 1 } },
        DAY,
        PM,
      ),
    ).toBeNull();
  });
});
