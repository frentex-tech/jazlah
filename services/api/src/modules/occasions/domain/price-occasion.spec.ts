import { Money } from '@common/money/money';
import type { NewOccasionRequestLine } from './new-occasion-request-line.type';
import { priceOccasion } from './price-occasion';

const line = (
  quantity: number,
  unit: number,
  name: { ar: string; en: string },
  cook: { extra: number; ar: string; en: string } | null = null,
): NewOccasionRequestLine => ({
  productId: 'p',
  sizeId: 's',
  quantity,
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  cookDishId: cook === null ? null : 'dish',
  estimateUnit: Money.of(unit),
  unit: Money.of(unit),
  cookExtraPerUnit: Money.of(cook?.extra ?? 0),
  names: {
    name,
    imageUrl: null,
    size: { id: 's', approxWeightGrams: 18000, tag: null },
    cutting: null,
    exclusions: [],
    cookDish:
      cook === null ? null : { id: 'dish', name: { ar: cook.ar, en: cook.en } },
  },
});

const amounts = (pricing: ReturnType<typeof priceOccasion>) =>
  pricing.breakdown.map((e) => [e.kind, e.label.en, e.amount.halalas]);

describe('priceOccasion', () => {
  it('prices Ex A: 2 × Naemi at 150,000 and delivery 2,500', () => {
    const pricing = priceOccasion({
      lines: [line(2, 150_000, { ar: 'خروف نعيمي', en: 'Naemi lamb' })],
      services: Money.zero(),
      delivery: Money.of(2_500),
    });
    expect(pricing.total.halalas).toBe(302_500);
    expect(pricing.vat.halalas).toBe(39_457);
    expect(pricing.breakdown.map((e) => e.label.ar)).toEqual([
      '2 × خروف نعيمي',
      'التوصيل',
      'شامل ضريبة القيمة المضافة 15%',
    ]);
    expect(amounts(pricing)).toEqual([
      ['line', '2 × Naemi lamb', 300_000],
      ['delivery', 'Delivery', 2_500],
      ['vat', 'Includes 15% VAT', 39_457],
    ]);
  });

  it('prices Ex B: the admin quote with services and delivery, odd rounding', () => {
    const pricing = priceOccasion({
      lines: [line(8, 118_000, { ar: 'حري', en: 'Harri' })],
      services: Money.of(49_567),
      delivery: Money.of(5_000),
    });
    expect(pricing.total.halalas).toBe(998_567);
    expect(pricing.vat.halalas).toBe(130_248);
    expect(amounts(pricing)).toEqual([
      ['line', '8 × Harri', 944_000],
      ['services', 'Slaughter, cutting and packing', 49_567],
      ['delivery', 'Delivery', 5_000],
      ['vat', 'Includes 15% VAT', 130_248],
    ]);
  });

  it('prices Ex C: a cook row per line with a dish, no delivery row for pickup', () => {
    const pricing = priceOccasion({
      lines: [
        line(
          3,
          90_000,
          { ar: 'ماعز', en: 'Goat' },
          { extra: 6_000, ar: 'مندي', en: 'Mandi' },
        ),
      ],
      services: Money.zero(),
      delivery: Money.zero(),
    });
    expect(pricing.lines).toEqual([
      { line: Money.of(270_000), cook: Money.of(18_000) },
    ]);
    expect(pricing.total.halalas).toBe(288_000);
    expect(pricing.vat.halalas).toBe(37_565);
    expect(pricing.breakdown.map((e) => e.kind)).toEqual([
      'line',
      'cook',
      'vat',
    ]);
  });

  it('puts the cook prefix before the dish once, also when the name already starts with it (#959)', () => {
    const cookLabels = (cook: { ar: string; en: string }) =>
      priceOccasion({
        lines: [
          line(
            2,
            90_000,
            { ar: 'ماعز', en: 'Goat' },
            { extra: 6_000, ...cook },
          ),
        ],
        services: Money.zero(),
        delivery: Money.zero(),
      }).breakdown.find((e) => e.kind === 'cook')?.label;
    expect(cookLabels({ ar: 'مندي', en: 'Mandi' })).toEqual({
      ar: '2 × طبخ مندي',
      en: '2 × Cooking Mandi',
    });
    expect(cookLabels({ ar: 'طبخ ذبيحة كبسة', en: 'cooking kabsa' })).toEqual({
      ar: '2 × طبخ ذبيحة كبسة',
      en: '2 × cooking kabsa',
    });
    // Only the whole word: «طبخات» still gets the prefix.
    expect(cookLabels({ ar: 'طبخات', en: 'Cookingpot' })).toEqual({
      ar: '2 × طبخ طبخات',
      en: '2 × Cooking Cookingpot',
    });
  });

  it('gives zero for no lines', () => {
    const pricing = priceOccasion({
      lines: [],
      services: Money.zero(),
      delivery: Money.zero(),
    });
    expect(pricing.total.halalas).toBe(0);
    expect(pricing.vat.halalas).toBe(0);
  });
});
