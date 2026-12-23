import { GetOccasionAvailabilityUseCase } from './get-occasion-availability.use-case';
import { OCCASION_KIT, occasionTestKit } from './occasion-test-kit.fake';

const k = OCCASION_KIT;

function setUp() {
  const kit = occasionTestKit();
  const useCase = new GetOccasionAvailabilityUseCase(
    kit.settings,
    kit.operations,
    kit.bookings,
    kit.addresses,
    kit.pickupPoints,
    kit.clock,
  );
  return { ...kit, useCase };
}

describe('GetOccasionAvailabilityUseCase', () => {
  it('lists the days from today + 3 to the horizon, with what each day can still take', async () => {
    const { useCase, bookings, operations } = setUp();
    bookings.booked.set('2027-01-08', 6).set('2027-01-09', 20);
    operations.operations = {
      ...operations.operations,
      closedDays: [{ date: '2027-01-10', scope: 'both' }],
    };
    const view = await useCase.execute({
      userId: k.userId,
      fulfilment: 'delivery',
      addressId: k.homeId,
    });
    expect(view.covered).toBe(true);
    expect(view.availability.earliestDate).toBe('2027-01-07');
    expect(view.availability.days.slice(0, 4)).toEqual([
      { date: '2027-01-07', status: 'available', remaining: 20 },
      { date: '2027-01-08', status: 'available', remaining: 14 },
      { date: '2027-01-09', status: 'full', remaining: 0 },
      { date: '2027-01-10', status: 'closed', remaining: 0 },
    ]);
    expect(view.availability.days.at(-1)?.date).toBe('2027-02-02');
    expect(view.arrivalWindows).toHaveLength(3);
    expect(view.pickupPoint).toBeNull();
  });

  it('starts a day later once today’s cut-off has passed', async () => {
    const { useCase, operations } = setUp();
    operations.operations = { ...operations.operations, cutoffTime: '11:59' };
    const view = await useCase.execute({
      userId: k.userId,
      fulfilment: 'pickup',
      addressId: null,
    });
    expect(view.availability.earliestDate).toBe('2027-01-08');
  });

  it('gives no days outside every zone', async () => {
    const { useCase } = setUp();
    const view = await useCase.execute({
      userId: k.userId,
      fulfilment: 'delivery',
      addressId: k.farId,
    });
    expect(view.covered).toBe(false);
    expect(view.availability.days).toEqual([]);
  });

  it('answers the pickup point for pickup, always covered', async () => {
    const { useCase, pickupPoints } = setUp();
    const view = await useCase.execute({
      userId: k.userId,
      fulfilment: 'pickup',
      addressId: null,
    });
    expect(view.covered).toBe(true);
    expect(view.pickupPoint).toEqual(pickupPoints.point);
  });

  it('refuses another customer’s address, and delivery without one', async () => {
    const { useCase } = setUp();
    await expect(
      useCase.execute({
        userId: k.userId,
        fulfilment: 'delivery',
        addressId: k.otherHomeId,
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      useCase.execute({
        userId: k.userId,
        fulfilment: 'delivery',
        addressId: null,
      }),
    ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  });
});
