import { Money } from '@common/money/money';
import { offeredCooking } from './offered-cooking';
import type { ProductDetails } from './product-details.type';

const KABSA = {
  dishId: 'kabsa',
  name: { ar: 'كبسة', en: 'Kabsa' },
  servesPeople: 6,
  extraPrice: Money.of(6_000),
};
const MANDI = { ...KABSA, dishId: 'mandi', name: { ar: 'مندي', en: 'Mandi' } };

const CARCASS = {
  isAvailable: true,
  orderType: 'ready_meat',
  fulfilment: 'both',
  dishId: null,
  dish: null,
  cookOptions: [KABSA, MANDI],
} as unknown as ProductDetails;
const COOKED = {
  isAvailable: true,
  orderType: 'cooked',
  dishId: 'mandi',
  dish: { id: 'mandi', name: MANDI.name, servesPeople: 4 },
  cookOptions: [],
} as unknown as ProductDetails;

describe('offeredCooking', () => {
  it('offers no cook option while the kitchens flag is off', () => {
    expect(
      offeredCooking(CARCASS, false, new Set(['kabsa']))?.cookOptions,
    ).toEqual([]);
  });

  it('hides a cooked product while the kitchens flag is off', () => {
    expect(offeredCooking(COOKED, false, new Set(['mandi']))).toBeNull();
  });

  it('offers only the cook options of cookable dishes', () => {
    expect(
      offeredCooking(CARCASS, true, new Set(['kabsa']))?.cookOptions,
    ).toEqual([KABSA]);
  });

  it('offers no cook option on a pickup-only product (cooking is delivered only)', () => {
    const pickupOnly = { ...CARCASS, fulfilment: 'pickup' } as ProductDetails;
    expect(
      offeredCooking(pickupOnly, true, new Set(['kabsa']))?.cookOptions,
    ).toEqual([]);
  });

  it('keeps a cooked product of a cookable dish available', () => {
    expect(offeredCooking(COOKED, true, new Set(['mandi']))?.isAvailable).toBe(
      true,
    );
  });

  it('makes a cooked product whose dish no active kitchen cooks unavailable', () => {
    expect(offeredCooking(COOKED, true, new Set())?.isAvailable).toBe(false);
  });
});
