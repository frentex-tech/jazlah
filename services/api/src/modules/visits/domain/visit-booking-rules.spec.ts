import { visitBookingCancelRefund } from './visit-booking-cancel-refund';
import { visitBookingCustomerActions } from './visit-booking-customer-actions';
import { visitBookingFeeCredit } from './visit-booking-fee-credit';
import { visitBookingVendorActions } from './visit-booking-vendor-actions';

const now = new Date('2027-01-07T05:00:00.000Z');
const hours = (n: number) => new Date(now.getTime() + n * 3_600_000);
const moment = { now, today: '2027-01-07', yesterday: '2027-01-06' };

describe('visit booking rules', () => {
  it('gives the customer pay and cancel while the hold lasts, cancel before the start', () => {
    expect(
      visitBookingCustomerActions(
        {
          status: 'pending_payment',
          startsAt: hours(5),
          paymentExpiresAt: hours(1),
        },
        now,
      ),
    ).toEqual(['pay', 'cancel']);
    expect(
      visitBookingCustomerActions(
        {
          status: 'pending_payment',
          startsAt: hours(5),
          paymentExpiresAt: now,
        },
        now,
      ),
    ).toEqual([]);
    expect(
      visitBookingCustomerActions(
        { status: 'booked', startsAt: now, paymentExpiresAt: null },
        now,
      ),
    ).toEqual([]);
  });

  it('gives the vendor check-in today or yesterday and no-show from the start', () => {
    expect(
      visitBookingVendorActions(
        { status: 'booked', startsAt: hours(-1), date: '2027-01-07' },
        moment,
      ),
    ).toEqual(['check_in', 'no_show', 'cancel']);
    expect(
      visitBookingVendorActions(
        { status: 'booked', startsAt: hours(48), date: '2027-01-09' },
        moment,
      ),
    ).toEqual(['cancel']);
    expect(
      visitBookingVendorActions(
        { status: 'checked_in', startsAt: hours(-1), date: '2027-01-07' },
        moment,
      ),
    ).toEqual([]);
  });

  it('refunds the whole fee to a vendor cancel or one 24 hours ahead, else nothing', () => {
    const paid = {
      feeHalalas: 5_000,
      feePaidAt: hours(-48),
      startsAt: hours(24),
    };
    expect(visitBookingCancelRefund(paid, 'customer', now)).toBe(5_000);
    expect(
      visitBookingCancelRefund(
        { ...paid, startsAt: hours(23) },
        'customer',
        now,
      ),
    ).toBe(0);
    expect(
      visitBookingCancelRefund({ ...paid, startsAt: hours(1) }, 'vendor', now),
    ).toBe(5_000);
    expect(
      visitBookingCancelRefund({ ...paid, feePaidAt: null }, 'vendor', now),
    ).toBe(0);
  });

  it('credits a paid fee once the visit happened, if the vendor offers it', () => {
    const visit = {
      feeCreditAvailable: true,
      feeHalalas: 5_000,
      feePaidAt: now,
      refundStatus: null,
      status: 'checked_in',
      completedAt: null,
    } as const;
    expect(visitBookingFeeCredit(visit, now)).toBe(5_000);
    expect(visitBookingFeeCredit({ ...visit, status: 'booked' }, now)).toBe(0);
    expect(
      visitBookingFeeCredit({ ...visit, feeCreditAvailable: false }, now),
    ).toBe(0);
    expect(
      visitBookingFeeCredit({ ...visit, refundStatus: 'pending' }, now),
    ).toBe(0);
  });

  it('ends the credit exactly 7 days after completion', () => {
    const week = 7 * 24 * 3_600_000;
    const completed = {
      feeCreditAvailable: true,
      feeHalalas: 5_000,
      feePaidAt: now,
      refundStatus: null,
      status: 'completed',
      completedAt: now,
    } as const;
    const at = (ms: number) => new Date(now.getTime() + ms);
    expect(visitBookingFeeCredit(completed, at(week - 1))).toBe(5_000);
    expect(visitBookingFeeCredit(completed, at(week))).toBe(0);
  });
});
