import { FakePaymentProvider } from '@integrations/payments/testing';
import { ExpireVisitPaymentsUseCase } from './expire-visit-payments.use-case';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

describe('ExpireVisitPaymentsUseCase', () => {
  it('expires a pending booking once its hold ended and frees its seats', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new ExpireVisitPaymentsUseCase(
      kit.bookings,
      kit.payments,
      kit.transactions,
      kit.clock,
    );
    const { booking, payment } = await pendingCardBooking(kit);
    kit.bookings.seats.set('vendor-1|2027-01-10|600', 2);
    expect(await useCase.execute()).toBe(0);
    kit.clock.set(new Date(kit.clock.now().getTime() + 15 * 60_000));
    expect(await useCase.execute()).toBe(1);
    expect(await kit.bookings.find(booking.id)).toMatchObject({
      status: 'expired',
      paymentExpiresAt: null,
      refundHalalas: 0,
    });
    expect((await kit.payments.find(payment.id))?.status).toBe('cancelled');
    expect(kit.bookings.seatsOf('vendor-1', '2027-01-10', 600)).toBe(0);
  });
});
