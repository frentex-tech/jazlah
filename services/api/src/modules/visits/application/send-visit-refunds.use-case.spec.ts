import { FakePaymentProvider } from '@integrations/payments/testing';
import { SendVisitRefundsUseCase } from './send-visit-refunds.use-case';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

describe('SendVisitRefundsUseCase', () => {
  it('retries a refused refund on the next run until it goes through', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new SendVisitRefundsUseCase(
      kit.refunds,
      kit.payments,
      kit.providers,
      kit.completer,
    );
    const { booking, payment } = await pendingCardBooking(kit);
    kit.provider.resolve(payment.id, 'captured');
    await kit.payments.move(payment, 'captured');
    await kit.bookings.update(booking.id, {
      status: 'cancelled',
      refundHalalas: 5_000,
      refundStatus: 'pending',
    });
    await kit.payments.startRefund(payment, 'visit_cancel');
    await kit.refunds.request(payment.id, booking.id);

    kit.provider.failRefund = true;
    expect(await useCase.execute()).toBe(0);
    expect(await kit.refunds.pending()).toHaveLength(1);

    kit.provider.failRefund = false;
    expect(await useCase.execute()).toBe(1);
    expect(await kit.refunds.pending()).toEqual([]);
    expect((await kit.bookings.find(booking.id))?.refundStatus).toBe(
      'refunded',
    );
    expect((await kit.payments.find(payment.id))?.status).toBe('refunded');
    expect(await useCase.execute()).toBe(0);
  });

  it('completes a message whose payment has no pending refund', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new SendVisitRefundsUseCase(
      kit.refunds,
      kit.payments,
      kit.providers,
      kit.completer,
    );
    await kit.refunds.request('payment-gone', 'booking-1');
    expect(await useCase.execute()).toBe(0);
    expect(await kit.refunds.pending()).toEqual([]);
  });
});
