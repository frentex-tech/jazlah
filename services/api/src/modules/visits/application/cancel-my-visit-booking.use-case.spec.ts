import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import { CancelMyVisitBookingUseCase } from './cancel-my-visit-booking.use-case';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

function setUp() {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const useCase = new CancelMyVisitBookingUseCase(
    kit.bookings,
    kit.canceller,
    kit.views,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

describe('CancelMyVisitBookingUseCase', () => {
  it('refunds a card fee in full 24 hours or more before, through the refund row', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed();
    kit.bookings.seats.set('vendor-1|2027-01-10|600', 2);
    const payment = await kit.payments.create(
      {
        orderId: null,
        visitBookingId: booking.id,
        provider: 'fake',
        method: 'card',
        amount: Money.of(5_000),
        createdAt: kit.clock.now(),
      },
      'key',
    );
    await kit.payments.move(payment, 'captured');
    const view = await useCase.execute('user-1', booking.id, 'plans changed');
    expect(view.booking).toMatchObject({
      status: 'cancelled',
      cancelledBy: 'customer',
      refundHalalas: 5_000,
      refundStatus: 'pending',
    });
    expect(kit.payments.refunds.get(payment.id)?.reason).toBe('visit_cancel');
    expect(await kit.refunds.pending()).toHaveLength(1);
    expect(kit.bookings.seatsOf('vendor-1', '2027-01-10', 600)).toBe(0);
    expect(kit.published).toHaveLength(1);
    expect(kit.notices.sent).toEqual([]);
  });

  it('gives a wallet fee back at once, and a repeat refunds nothing more', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({ feePaidWith: 'wallet' });
    await useCase.execute('user-1', booking.id, null);
    const again = await useCase.execute('user-1', booking.id, null);
    expect(again.booking.refundStatus).toBe('refunded');
    expect(kit.wallet.movements).toEqual([
      { kind: 'visit_refund', bookingId: booking.id, halalas: 5_000 },
    ]);
  });

  it('refunds nothing inside 24 hours', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      startsAt: new Date(kit.clock.now().getTime() + 23 * 3_600_000),
    });
    const view = await useCase.execute('user-1', booking.id, null);
    expect(view.booking).toMatchObject({
      refundHalalas: 0,
      refundStatus: null,
    });
    await useCase.execute('user-1', booking.id, null);
    // The fee the customer gave up is the vendor's (E1), once.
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

  it('earns nothing on a refunded cancel or an unpaid pending one', async () => {
    const { kit, useCase } = setUp();
    const early = kit.bookings.seed({ feePaidWith: 'wallet' });
    await useCase.execute('user-1', early.id, null);
    const { booking } = await pendingCardBooking(kit);
    await useCase.execute('user-1', booking.id, null);
    expect(kit.earnings.entries).toEqual([]);
  });

  it('cancels a pending booking’s open attempt', async () => {
    const { kit, useCase } = setUp();
    const { booking, payment } = await pendingCardBooking(kit);
    await useCase.execute('user-1', booking.id, null);
    expect((await kit.payments.find(payment.id))?.status).toBe('cancelled');
    expect(kit.published).toEqual([]);
  });

  it('refuses after the start, and hides another customer’s booking', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({ startsAt: kit.clock.now() });
    expect(
      await visitErrorOf(useCase.execute('user-1', booking.id, null)),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'booked', action: 'cancel' },
    ]);
    expect(
      await visitErrorOf(useCase.execute('user-2', booking.id, null)),
    ).toEqual(['NOT_FOUND', undefined]);
  });
});
