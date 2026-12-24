import type { CookingKitchen } from './cooking-kitchen.type';
import { evaluateKitchens } from './evaluate-kitchens';

const kitchen = (
  overrides: Partial<CookingKitchen> & { id: string },
): CookingKitchen => ({
  name: { ar: overrides.id, en: overrides.id },
  status: 'active',
  zoneIds: ['zone-1'],
  dishIds: ['dish-1'],
  dailyCapacity: 10,
  booked: 0,
  latitude: 24.7,
  longitude: 46.7,
  phone: null,
  address: 'الرياض',
  ...overrides,
});

const need = {
  zoneId: 'zone-1',
  point: { latitude: 24.7, longitude: 46.7 },
  dishIds: ['dish-1'],
  quantity: 2,
};

describe('evaluateKitchens', () => {
  it('orders by distance, then load, then id, and says why each fits or not', () => {
    const fits = evaluateKitchens(
      [
        kitchen({ id: 'far', latitude: 25.7 }),
        kitchen({ id: 'b', booked: 3 }),
        kitchen({ id: 'a', booked: 3 }),
        kitchen({ id: 'light', booked: 1 }),
      ],
      need,
    );

    expect(fits.map((fit) => fit.kitchen.id)).toEqual([
      'light',
      'a',
      'b',
      'far',
    ]);
    expect(fits[0]).toMatchObject({
      remaining: 9,
      distanceKm: 0,
      available: true,
    });
    expect(fits[3]?.distanceKm).toBeGreaterThan(100);
  });

  it('is not available paused, outside the zone, without a dish or without room', () => {
    const fits = evaluateKitchens(
      [
        kitchen({ id: 'paused', status: 'paused' }),
        kitchen({ id: 'zone', zoneIds: ['zone-2'] }),
        kitchen({ id: 'dish', dishIds: ['dish-2'] }),
        kitchen({ id: 'full', booked: 9 }),
      ],
      need,
    );

    expect(fits.every((fit) => !fit.available)).toBe(true);
    expect(fits.find((fit) => fit.kitchen.id === 'zone')?.servesZone).toBe(
      false,
    );
    expect(fits.find((fit) => fit.kitchen.id === 'dish')?.cooksDishes).toBe(
      false,
    );
    expect(fits.find((fit) => fit.kitchen.id === 'full')?.remaining).toBe(1);
  });

  it('serves no zone without one, and has no distance without a point', () => {
    const [fit] = evaluateKitchens([kitchen({ id: 'k' })], {
      ...need,
      zoneId: null,
      point: null,
    });
    expect(fit).toMatchObject({
      servesZone: false,
      distanceKm: null,
      available: false,
    });
  });
});
