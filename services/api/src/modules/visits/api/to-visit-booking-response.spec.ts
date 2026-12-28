import { FakePaymentProvider } from '@integrations/payments/testing';
import { seedAnimal } from '../application/reserved-animals-test-kit.fake';
import { visitBookingTestKit } from '../application/visit-booking-test-kit.fake';
import { toAdminVisitBookingResponse } from './to-admin-visit-booking-response';
import { toVendorVisitBookingResponse } from './to-vendor-visit-booking-response';
import { toVisitBookingResponse } from './to-visit-booking-response';

describe('booking responses’ animals (animals.md §4.5)', () => {
  it('sends `animals: []` before any and each animal’s brief after', async () => {
    const kit = visitBookingTestKit(new FakePaymentProvider());
    const booking = kit.bookings.seed();
    const none = await kit.views.one(booking);
    expect(toVisitBookingResponse(none).animals).toEqual([]);
    expect(toVendorVisitBookingResponse(none).animals).toEqual([]);
    expect(toAdminVisitBookingResponse(none).animals).toEqual([]);

    const first = await seedAnimal(kit.animals, (a) => ({
      ...a,
      bookingId: booking.id,
    }));
    const second = await seedAnimal(kit.animals, (a) => ({
      ...a,
      bookingId: booking.id,
      status: 'cancelled',
    }));
    const two = await kit.views.one(booking);
    const expected = [
      {
        id: first.id,
        number: 'AN-000001',
        status: 'reserved',
        tagNumber: 'SA-1',
        agreedPriceHalalas: 210_000,
      },
      {
        id: second.id,
        number: 'AN-000002',
        status: 'cancelled',
        tagNumber: 'SA-2',
        agreedPriceHalalas: 210_000,
      },
    ];
    expect(toVisitBookingResponse(two).animals).toEqual(expected);
    expect(toVendorVisitBookingResponse(two).animals).toEqual(expected);
    expect(toAdminVisitBookingResponse(two).animals).toEqual(expected);
    const [row] = await kit.views.load([booking]);
    expect(toVisitBookingResponse(row)).not.toHaveProperty('animals');
    expect(toVendorVisitBookingResponse(row)).not.toHaveProperty('animals');
    expect(toAdminVisitBookingResponse(row)).not.toHaveProperty('animals');
  });
});
