import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AdhaSlotPlan } from './adha-slot-plan.type';
import { assertAdhaBookingsKept } from './assert-adha-bookings-kept';

const kept = { id: 'kept', date: '2027-05-16', start: '07:00', capacity: 5 };
const dropped = {
  id: 'gone',
  date: '2027-05-17',
  start: '08:00',
  capacity: 40,
};
const plan: AdhaSlotPlan = { kept: [kept], dropped: [dropped] };

const failureOf = (run: () => void) => {
  try {
    run();
    return null;
  } catch (error) {
    return error instanceof AppError ? error : 'other';
  }
};

describe('assertAdhaBookingsKept', () => {
  it('passes without live bookings, and with a capacity equal to one vendor’s bookings', () => {
    expect(failureOf(() => assertAdhaBookingsKept(plan, new Map()))).toBeNull();
    expect(
      failureOf(() =>
        assertAdhaBookingsKept(
          plan,
          new Map([['kept', { total: 9, maxVendor: 5 }]]),
        ),
      ),
    ).toBeNull();
  });

  it('refuses dropping a slot with a booking (ADHA_SLOT_HAS_BOOKINGS)', () => {
    expect(
      failureOf(() =>
        assertAdhaBookingsKept(
          plan,
          new Map([['gone', { total: 3, maxVendor: 2 }]]),
        ),
      ),
    ).toMatchObject({
      code: ErrorCode.ADHA_SLOT_HAS_BOOKINGS,
      details: { date: '2027-05-17', start: '08:00', booked: 3 },
    });
  });

  it('refuses a capacity below one vendor’s bookings (ADHA_CAPACITY_BELOW_BOOKED)', () => {
    expect(
      failureOf(() =>
        assertAdhaBookingsKept(
          plan,
          new Map([['kept', { total: 6, maxVendor: 6 }]]),
        ),
      ),
    ).toMatchObject({
      code: ErrorCode.ADHA_CAPACITY_BELOW_BOOKED,
      details: {
        date: '2027-05-16',
        start: '07:00',
        capacity: 5,
        maxVendorBooked: 6,
      },
    });
  });
});
