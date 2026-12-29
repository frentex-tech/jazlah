import { FakePaymentProvider } from '@integrations/payments/testing';
import { SendVisitRemindersUseCase } from './send-visit-reminders.use-case';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

function setUp(visits = true) {
  const kit = visitBookingTestKit(new FakePaymentProvider());
  const useCase = new SendVisitRemindersUseCase(
    kit.bookings,
    kit.parties,
    kit.notices,
    { isEnabled: () => Promise.resolve(visits) },
    kit.transactions,
    kit.clock,
  );
  const inHours = (hours: number) =>
    new Date(kit.clock.now().getTime() + hours * 3_600_000);
  return { kit, useCase, inHours };
}

describe('SendVisitRemindersUseCase', () => {
  it('sends the 24-hour and the 2-hour reminders of bookings made before them', async () => {
    const { kit, useCase, inHours } = setUp();
    const day = kit.bookings.seed({ startsAt: inHours(23) });
    const soon = kit.bookings.seed({ startsAt: inHours(1.5) });
    kit.bookings.seed({ startsAt: inHours(30) });
    expect(await useCase.execute()).toBe(2);
    expect(kit.notices.sent).toEqual([
      expect.objectContaining({ kind: 'reminder24h', bookingId: day.id }),
      expect.objectContaining({ kind: 'reminder2h', bookingId: soon.id }),
    ]);
  });

  it('skips a reminder whose moment passed before the booking was made', async () => {
    const { kit, useCase, inHours } = setUp();
    kit.bookings.seed({ startsAt: inHours(1), bookedAt: inHours(-0.5) });
    expect(await useCase.execute()).toBe(0);
  });

  it('sends nothing while visits are off', async () => {
    const { kit, useCase, inHours } = setUp(false);
    kit.bookings.seed({ startsAt: inHours(1) });
    expect(await useCase.execute()).toBe(0);
  });
});
