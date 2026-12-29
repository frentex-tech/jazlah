import { FakePaymentProvider } from '@integrations/payments/testing';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import { CreateVisitBookingUseCase } from './create-visit-booking.use-case';
import type { BookableVisitSlot } from './bookable-visit-slot.type';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

function setUp(fee = 5_000, capacity = 10) {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const bookable: BookableVisitSlot = {
    vendor: {
      vendorId: 'vendor-1',
      visitsEnabled: true,
      visitFeeHalalas: fee,
      feeCreditAvailable: true,
      farm: null,
      active: true,
    },
    settings: {
      defaultSlots: {} as BookableVisitSlot['settings']['defaultSlots'],
      maxVisitorsPerBooking: 6,
      bookingHorizonDays: 30,
      minLeadMinutes: 60,
      depositPayHours: 24,
    },
    slot: { startMinute: 600, endMinute: 660, capacity },
    startsAt: new Date('2027-01-10T07:00:00.000Z'),
    endsAt: new Date('2027-01-10T08:00:00.000Z'),
  };
  const useCase = new CreateVisitBookingUseCase(
    { execute: () => Promise.resolve(bookable) },
    kit.bookings,
    kit.payments,
    kit.providers,
    kit.wallet,
    kit.booker,
    kit.sessions,
    kit.views,
    kit.transactions,
    kit.idempotency,
    kit.clock,
  );
  return { kit, useCase };
}

const command = {
  userId: 'user-1',
  idempotencyKey: 'key-1',
  vendorId: 'vendor-1',
  date: '2027-01-10',
  start: '10:00',
  visitors: 2,
} as const;

describe('CreateVisitBookingUseCase', () => {
  it('books a free visit at once and notifies the customer', async () => {
    const { kit, useCase } = setUp(0);
    const view = await useCase.execute(command, 'ar');
    expect(view.booking.status).toBe('booked');
    expect(view.payment).toBeNull();
    expect(kit.bookings.seatsOf('vendor-1', '2027-01-10', 600)).toBe(2);
    expect(kit.notices.sent.map((n) => n.kind)).toEqual(['booked']);
    expect(kit.published).toHaveLength(1);
  });

  it('holds the seats behind a card attempt whose page opens', async () => {
    const { kit, useCase } = setUp();
    const view = await useCase.execute({ ...command, method: 'card' }, 'en');
    expect(view.booking.status).toBe('pending_payment');
    expect(view.booking.paymentExpiresAt?.getTime()).toBeGreaterThan(
      kit.clock.now().getTime(),
    );
    expect(view.payment?.attempt.visitBookingId).toBe(view.booking.id);
    expect(view.payment?.nextAction?.returnUrl).toBe(
      `http://localhost/v1/webhooks/payments/fake/return/visit/${view.booking.id}`,
    );
    expect(kit.notices.sent).toEqual([]);
  });

  it('takes the whole fee from the wallet and books', async () => {
    const { kit, useCase } = setUp();
    kit.wallet.balances.set('user-1', 9_000);
    const view = await useCase.execute({ ...command, method: 'wallet' }, 'ar');
    expect(view.booking).toMatchObject({
      status: 'booked',
      feePaidWith: 'wallet',
    });
    expect(kit.wallet.balances.get('user-1')).toBe(4_000);
  });

  it('refuses a paid visit without a method, and too many visitors', async () => {
    const { useCase } = setUp();
    expect(await visitErrorOf(useCase.execute(command, 'ar'))).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'method', constraints: ['isDefined'] }],
    ]);
    expect(
      await visitErrorOf(
        useCase.execute({ ...command, visitors: 7, method: 'card' }, 'ar'),
      ),
    ).toEqual(['VISIT_VISITORS_LIMIT', { max: 6 }]);
  });

  it('refuses the seats past capacity with what remains', async () => {
    const { kit, useCase } = setUp(0, 3);
    kit.bookings.seats.set('vendor-1|2027-01-10|600', 2);
    expect(await visitErrorOf(useCase.execute(command, 'ar'))).toEqual([
      'SLOT_FULL',
      { date: '2027-01-10', start: '10:00', remaining: 1 },
    ]);
  });

  it('refuses a second active booking of the same slot', async () => {
    const { kit, useCase } = setUp(0);
    const first = kit.bookings.seed();
    expect(await visitErrorOf(useCase.execute(command, 'ar'))).toEqual([
      'VISIT_ALREADY_BOOKED',
      { bookingId: first.id },
    ]);
  });
});
