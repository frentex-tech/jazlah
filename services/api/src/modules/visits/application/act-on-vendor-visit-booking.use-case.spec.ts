import { FakePaymentProvider } from '@integrations/payments/testing';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import { ActOnVendorVisitBookingUseCase } from './act-on-vendor-visit-booking.use-case';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

function setUp() {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const useCase = new ActOnVendorVisitBookingUseCase(
    kit.bookings,
    kit.canceller,
    kit.views,
    kit.transactions,
    kit.clock,
    kit.earnings,
  );
  return { kit, useCase };
}

/** 2027-01-07 10:00 Riyadh, two hours after the kit's now. */
const today = {
  date: '2027-01-07',
  startsAt: new Date('2027-01-07T07:00:00.000Z'),
};

describe('ActOnVendorVisitBookingUseCase', () => {
  it('checks a visit of today in, and a repeat answers it again', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed(today);
    await useCase.execute('vendor-1', booking.id, 'check_in');
    const again = await useCase.execute('vendor-1', booking.id, 'check_in');
    expect(again.booking).toMatchObject({
      status: 'checked_in',
      checkedInAt: kit.clock.now(),
    });
  });

  it('refuses a no-show before the start and a check-in on another day', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed(today);
    expect(
      await visitErrorOf(useCase.execute('vendor-1', booking.id, 'no_show')),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'booked', action: 'no_show' },
    ]);
    const later = kit.bookings.seed();
    expect(
      await visitErrorOf(useCase.execute('vendor-1', later.id, 'check_in')),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'booked', action: 'check_in' },
    ]);
  });

  it('cancels with the whole fee back to the wallet and tells the customer', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({ ...today, feePaidWith: 'wallet' });
    const view = await useCase.execute(
      'vendor-1',
      booking.id,
      'cancel',
      'Rain',
    );
    expect(view.booking).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'vendor',
      cancelReason: 'Rain',
      refundHalalas: 5_000,
      refundStatus: 'refunded',
    });
    expect(kit.notices.sent.map((n) => n.kind)).toEqual(['cancelledByVendor']);
  });

  it('hides another vendor’s booking and one never booked', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed(today);
    const pending = kit.bookings.seed({
      status: 'pending_payment',
      bookedAt: null,
    });
    expect(
      await visitErrorOf(useCase.execute('vendor-2', booking.id, 'cancel')),
    ).toEqual(['NOT_FOUND', undefined]);
    expect(
      await visitErrorOf(useCase.execute('vendor-1', pending.id, 'cancel')),
    ).toEqual(['NOT_FOUND', undefined]);
  });

  it('earns the vendor the paid fee on a no-show (E1), once', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      ...today,
      startsAt: new Date(kit.clock.now().getTime() - 60_000),
      feeCreditAvailable: true,
    });
    await useCase.execute('vendor-1', booking.id, 'no_show');
    await useCase.execute('vendor-1', booking.id, 'no_show');
    expect(kit.earnings.entries).toEqual([
      {
        referenceType: 'visit-fee',
        referenceId: booking.id,
        vendorId: 'vendor-1',
        grossHalalas: 5_000,
        reference: `VS-${booking.number}`,
      },
    ]);
  });

  it('earns nothing on a check-in or a vendor cancel (full refund)', async () => {
    const { kit, useCase } = setUp();
    const visited = kit.bookings.seed(today);
    await useCase.execute('vendor-1', visited.id, 'check_in');
    const cancelled = kit.bookings.seed({ ...today, feePaidWith: 'wallet' });
    await useCase.execute('vendor-1', cancelled.id, 'cancel', 'Rain');
    expect(kit.earnings.entries).toEqual([]);
  });

  it('can’t cancel (and refund) a no-show whose fee was earned', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      ...today,
      status: 'no_show',
      feePaidWith: 'wallet',
    });
    expect(
      await visitErrorOf(useCase.execute('vendor-1', booking.id, 'cancel')),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'no_show', action: 'cancel' },
    ]);
    expect(kit.wallet.movements).toEqual([]);
    expect(kit.refunds.rows).toEqual([]);
  });
});
