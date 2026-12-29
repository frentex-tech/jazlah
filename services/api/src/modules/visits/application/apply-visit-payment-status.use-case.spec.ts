import { FakePaymentProvider } from '@integrations/payments/testing';
import { Money } from '@common/money/money';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import {
  pendingCardBooking,
  visitBookingTestKit,
} from './visit-booking-test-kit.fake';

async function captured(
  kit: ReturnType<typeof visitBookingTestKit<FakePaymentProvider>>,
) {
  const pending = await pendingCardBooking(kit);
  kit.provider.resolve(pending.payment.id, 'captured');
  const status = await kit.provider.getStatus({
    providerRef: pending.payment.id,
  });
  if (status === null) throw new Error('no status');
  return { ...pending, status };
}

describe('ApplyVisitPaymentStatusUseCase', () => {
  it('books a pending booking on capture, paid with the attempt method', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { booking, payment, status } = await captured(kit);
    await kit.apply.execute(payment, status);
    expect(await kit.bookings.find(booking.id)).toMatchObject({
      status: 'booked',
      feePaidWith: 'card',
      paymentExpiresAt: null,
    });
    expect((await kit.payments.find(payment.id))?.status).toBe('captured');
    expect(kit.notices.sent.map((n) => n.kind)).toEqual(['booked']);
  });

  it('refunds a late capture of an expired booking in full, once', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { booking, payment, status } = await captured(kit);
    await kit.bookings.update(booking.id, {
      status: 'expired',
      refundHalalas: 0,
    });
    await kit.apply.execute(payment, status);
    await kit.apply.execute(payment, status);
    expect(await kit.bookings.find(booking.id)).toMatchObject({
      status: 'expired',
      refundHalalas: 5_000,
      refundStatus: 'refunded',
    });
    expect((await kit.payments.find(payment.id))?.status).toBe('refunded');
    expect(kit.payments.refunds.get(payment.id)?.reason).toBe('late_capture');
    expect(
      kit.provider.calls.filter((call) => call.operation === 'refund'),
    ).toHaveLength(1);
    expect(kit.audit.rows.map((row) => row.action)).toEqual([
      'payments.payment.late_captured',
    ]);
  });

  it('leaves the late refund to the retry when the provider refuses', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { booking, payment, status } = await captured(kit);
    await kit.bookings.update(booking.id, { status: 'cancelled' });
    kit.provider.failRefund = true;
    await kit.apply.execute(payment, status);
    expect((await kit.bookings.find(booking.id))?.refundStatus).toBe('pending');
    expect(await kit.refunds.pending()).toHaveLength(1);
  });

  it('moves a failed attempt and keeps the hold', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { booking, payment } = await pendingCardBooking(kit);
    kit.provider.resolve(payment.id, 'failed');
    const status = await kit.provider.getStatus({ providerRef: payment.id });
    if (status === null) throw new Error('no status');
    await kit.apply.execute(payment, status);
    expect((await kit.payments.find(payment.id))?.status).toBe('failed');
    expect((await kit.bookings.find(booking.id))?.status).toBe(
      'pending_payment',
    );
  });

  it('refuses a status whose amount disagrees', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const { payment, status } = await captured(kit);
    expect(
      await visitErrorOf(
        kit.apply.execute(payment, { ...status, amount: Money.of(1) }),
      ),
    ).toEqual(['SERVICE_UNAVAILABLE', undefined]);
  });
});
