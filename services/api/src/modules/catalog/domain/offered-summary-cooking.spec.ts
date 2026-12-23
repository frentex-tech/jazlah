import { offeredSummaryCooking } from './offered-summary-cooking';
import type { ProductSummary } from './product-summary.type';

const CARCASS = {
  isAvailable: true,
  orderType: 'ready_meat',
  dishId: null,
  cookOptionDishIds: ['kabsa', 'mandi'],
} as unknown as ProductSummary;
const COOKED = {
  isAvailable: true,
  orderType: 'cooked',
  dishId: 'mandi',
  cookOptionDishIds: [],
} as unknown as ProductSummary;

describe('offeredSummaryCooking', () => {
  it('drops every cook option while the kitchens flag is off', () => {
    expect(
      offeredSummaryCooking(CARCASS, false, new Set(['kabsa']))
        .cookOptionDishIds,
    ).toEqual([]);
  });

  it('keeps only the cook options of cookable dishes', () => {
    expect(
      offeredSummaryCooking(CARCASS, true, new Set(['kabsa']))
        .cookOptionDishIds,
    ).toEqual(['kabsa']);
  });

  it('marks a cooked product unavailable when its dish is not cookable', () => {
    expect(offeredSummaryCooking(COOKED, true, new Set()).isAvailable).toBe(
      false,
    );
    expect(
      offeredSummaryCooking(COOKED, true, new Set(['mandi'])).isAvailable,
    ).toBe(true);
  });

  it('leaves an unavailable product unavailable', () => {
    expect(
      offeredSummaryCooking(
        { ...COOKED, isAvailable: false },
        true,
        new Set(['mandi']),
      ).isAvailable,
    ).toBe(false);
  });
});
