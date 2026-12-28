import { FakePaymentProvider } from '@integrations/payments/testing';
import { seedAnimal } from './reserved-animals-test-kit.fake';
import { visitErrorOf } from './visit-schedule-test-kit.fake';
import { GetMyVisitBookingUseCase } from './get-my-visit-booking.use-case';
import { GetVisitBookingUseCase } from './get-visit-booking.use-case';
import { ListMyVisitBookingsUseCase } from './list-my-visit-bookings.use-case';
import { ListVisitBookingsUseCase } from './list-visit-bookings.use-case';
import { visitBookingTestKit } from './visit-booking-test-kit.fake';

const page = { cursor: null, limit: 20 };

describe('visit booking reads', () => {
  it('shows the customer only their own booking, with its vendor', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new GetMyVisitBookingUseCase(kit.bookings, kit.views);
    const booking = kit.bookings.seed();
    const view = await useCase.execute('user-1', booking.id);
    expect(view.vendor?.name.en).toBe('Al Khair Farm');
    expect(view.moment.today).toBe('2027-01-07');
    expect(await visitErrorOf(useCase.execute('user-2', booking.id))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });

  it('splits the customer list into upcoming and past', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const useCase = new ListMyVisitBookingsUseCase(
      kit.bookings,
      kit.views,
      kit.clock,
    );
    const upcoming = kit.bookings.seed();
    const past = kit.bookings.seed({ status: 'cancelled' });
    const ids = async (when: 'upcoming' | 'past') =>
      (await useCase.execute('user-1', when, page)).items.map(
        (view) => view.booking.id,
      );
    expect(await ids('upcoming')).toEqual([upcoming.id]);
    expect(await ids('past')).toEqual([past.id]);
  });

  it('lists only booked bookings to the vendor and hides another vendor’s', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const list = new ListVisitBookingsUseCase(kit.bookings, kit.views);
    const get = new GetVisitBookingUseCase(kit.bookings, kit.views);
    const booked = kit.bookings.seed();
    const pending = kit.bookings.seed({
      status: 'pending_payment',
      bookedAt: null,
    });
    const found = await list.execute(
      { vendorId: 'vendor-1', bookedOnly: true },
      page,
    );
    expect(found.items.map((view) => view.booking.id)).toEqual([booked.id]);
    expect(await visitErrorOf(get.execute('vendor-1', pending.id))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
    expect(await visitErrorOf(get.execute('vendor-2', booked.id))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
    expect((await get.execute(null, pending.id)).booking.id).toBe(pending.id);
  });

  it('answers the detail with the booking’s animals, oldest first, cancelled included', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const mine = new GetMyVisitBookingUseCase(kit.bookings, kit.views);
    const get = new GetVisitBookingUseCase(kit.bookings, kit.views);
    const booking = kit.bookings.seed();
    expect((await mine.execute('user-1', booking.id)).animals).toEqual([]);
    const later = await seedAnimal(kit.animals, (a) => ({
      ...a,
      bookingId: booking.id,
      registeredAt: new Date('2027-01-07T07:00:00.000Z'),
    }));
    const earlier = await seedAnimal(kit.animals, (a) => ({
      ...a,
      bookingId: booking.id,
      status: 'cancelled',
      registeredAt: new Date('2027-01-07T06:00:00.000Z'),
    }));
    await seedAnimal(kit.animals, (a) => ({
      ...a,
      bookingId: 'another-booking',
    }));
    const ids = [earlier.id, later.id];
    expect(
      (await mine.execute('user-1', booking.id)).animals.map((a) => a.id),
    ).toEqual(ids);
    expect(
      (await get.execute('vendor-1', booking.id)).animals.map((a) => a.id),
    ).toEqual(ids);
    expect(
      (await get.execute(null, booking.id)).animals.map((a) => a.status),
    ).toEqual(['cancelled', 'reserved']);
  });
});
