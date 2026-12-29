import { FakePaymentProvider } from '@integrations/payments/testing';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import { PayVisitBookingUseCase } from './pay-visit-booking.use-case';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

function setUp() {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const useCase = new PayVisitBookingUseCase(
    kit.bookings,
    kit.payments,
    kit.providers,
    kit.wallet,
    kit.apply,
    kit.booker,
    kit.sessions,
    kit.views,
    kit.transactions,
    kit.idempotency,
    kit.clock,
  );
  return { kit, useCase };
}

const pay = (bookingId: string, method: 'card' | 'mada' | 'wallet') => ({
  userId: 'user-1',
  bookingId,
  idempotencyKey: 'key-2',
  method,
});

describe('PayVisitBookingUseCase', () => {
  it('answers the open attempt again for the same method', async () => {
    const { kit, useCase } = setUp();
    const { booking, payment } = await pendingCardBooking(kit);
    const view = await useCase.execute(pay(booking.id, 'card'), 'en');
    expect(view.payment?.attempt.id).toBe(payment.id);
    expect(kit.payments.attempts).toHaveLength(1);
  });

  it('refuses another method, the wallet included, while an attempt is open', async () => {
    const { kit, useCase } = setUp();
    const { booking, payment } = await pendingCardBooking(kit);
    kit.wallet.balances.set('user-1', 10_000);
    expect(
      await visitErrorOf(useCase.execute(pay(booking.id, 'wallet'), 'en')),
    ).toEqual(['PAYMENT_IN_PROGRESS', { paymentId: payment.id }]);
    expect(kit.wallet.movements).toEqual([]);
  });

  it('closes a stale attempt the provider did not capture and opens a new one', async () => {
    const { kit, useCase } = setUp();
    const { booking, payment } = await pendingCardBooking(kit);
    kit.clock.set(new Date(kit.clock.now().getTime() + 11 * 60_000));
    const view = await useCase.execute(pay(booking.id, 'mada'), 'en');
    expect((await kit.payments.find(payment.id))?.status).toBe('cancelled');
    expect(view.payment?.attempt).toMatchObject({
      method: 'mada',
      status: 'initiated',
    });
  });

  it('books a stale attempt the provider captured, and pay is then not allowed', async () => {
    const { kit, useCase } = setUp();
    const { booking, payment } = await pendingCardBooking(kit);
    kit.provider.resolve(payment.id, 'captured');
    kit.clock.set(new Date(kit.clock.now().getTime() + 11 * 60_000));
    expect(
      await visitErrorOf(useCase.execute(pay(booking.id, 'card'), 'en')),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'booked', action: 'pay' },
    ]);
    expect((await kit.bookings.find(booking.id))?.feePaidWith).toBe('card');
  });

  it('pays from the wallet with no open attempt', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      status: 'pending_payment',
      feePaidWith: null,
      feePaidAt: null,
      bookedAt: null,
      paymentExpiresAt: new Date(kit.clock.now().getTime() + 60_000),
    });
    kit.wallet.balances.set('user-1', 5_000);
    const view = await useCase.execute(pay(booking.id, 'wallet'), 'ar');
    expect(view.booking).toMatchObject({
      status: 'booked',
      feePaidWith: 'wallet',
    });
  });

  it('refuses once the hold ended, and another customer’s booking', async () => {
    const { kit, useCase } = setUp();
    const booking = kit.bookings.seed({
      status: 'pending_payment',
      paymentExpiresAt: kit.clock.now(),
    });
    expect(
      await visitErrorOf(useCase.execute(pay(booking.id, 'card'), 'en')),
    ).toEqual([
      'VISIT_ACTION_NOT_ALLOWED',
      { status: 'pending_payment', action: 'pay' },
    ]);
    expect(
      await visitErrorOf(
        useCase.execute({ ...pay(booking.id, 'card'), userId: 'user-2' }, 'en'),
      ),
    ).toEqual(['NOT_FOUND', undefined]);
  });
});
