import { FakePaymentProvider } from '@integrations/payments/testing';
import { CompleteVisitBookingsUseCase } from './complete-visit-bookings.use-case';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

describe('CompleteVisitBookingsUseCase', () => {
  it('completes past check-ins and marks bookings two days old as no-shows', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new CompleteVisitBookingsUseCase(
      kit.bookings,
      kit.transactions,
      kit.clock,
    );
    const visited = kit.bookings.seed({
      date: '2027-01-06',
      status: 'checked_in',
    });
    const today = kit.bookings.seed({
      date: '2027-01-07',
      status: 'checked_in',
    });
    const missed = kit.bookings.seed({ date: '2027-01-05' });
    const yesterday = kit.bookings.seed({ date: '2027-01-06' });
    expect(await useCase.execute()).toBe(2);
    expect((await kit.bookings.find(visited.id))?.status).toBe('completed');
    expect((await kit.bookings.find(missed.id))?.status).toBe('no_show');
    expect((await kit.bookings.find(today.id))?.status).toBe('checked_in');
    expect((await kit.bookings.find(yesterday.id))?.status).toBe('booked');
  });
});
