import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

describe('OpenVisitPaymentSessionUseCase', () => {
  it('keeps the provider page on the attempt, and a retry reuses it', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { payment } = await pendingCardBooking(kit);
    expect(payment.redirectUrl).not.toBeNull();
    kit.payments.attempts = kit.payments.attempts.map((row) => ({
      ...row,
      redirectUrl: null,
    }));
    await kit.sessions.execute({ ...payment, redirectUrl: null }, 'en');
    expect((await kit.payments.find(payment.id))?.redirectUrl).toBe(
      payment.redirectUrl,
    );
    expect(
      kit.provider.calls.filter((call) => call.operation === 'create'),
    ).toHaveLength(1);
  });

  it('keeps nothing once the hold ended', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const booking = kit.bookings.seed({
      status: 'pending_payment',
      paymentExpiresAt: kit.clock.now(),
    });
    const payment = await kit.payments.create(
      {
        orderId: null,
        visitBookingId: booking.id,
        provider: 'fake',
        method: 'mada',
        amount: Money.of(5_000),
        createdAt: kit.clock.now(),
      },
      'key',
    );
    kit.provider.failCreate = true;
    await kit.sessions.execute(payment, 'ar');
    expect((await kit.payments.find(payment.id))?.redirectUrl).toBeNull();
  });
});
