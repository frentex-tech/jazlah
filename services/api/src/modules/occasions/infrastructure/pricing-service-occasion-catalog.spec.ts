import { Money } from '@common/money/money';
import type {
  GetPublicProductUseCase,
  LineQuote,
  PricingService,
} from '@modules/catalog';
import type { OccasionLineChoice } from '../domain/occasion-line-choice.type';
import { PricingServiceOccasionCatalog } from './pricing-service-occasion-catalog';

const MANDI = { id: 'dish-mandi', name: { ar: 'مندي', en: 'Mandi' } };

/** The catalog over partial doubles: the product offers `cook` (null: no cook option). */
function catalogWith(cook: typeof MANDI | null) {
  const asked: { cookDishId: string | null }[] = [];
  const pricing = {
    quoteLines: (lines: { cookDishId: string | null }[]) => {
      asked.push(...lines);
      return Promise.resolve(
        lines.map((line): LineQuote => ({
          priced: {
            unitPrice: Money.of(line.cookDishId === null ? 90_000 : 96_000),
            lineTotal: Money.of(0),
            breakdown:
              line.cookDishId === null
                ? []
                : [
                    {
                      kind: 'cook',
                      optionId: line.cookDishId,
                      amount: Money.of(6_000),
                    },
                  ],
            errors: [],
          },
          product: {
            id: 'product-c',
            vendorId: 'vendor-1',
            categoryId: 'category-1',
            vendorName: null,
            name: { ar: 'تيس', en: 'Goat' },
            imageUrl: null,
            fulfilment: 'both',
            orderType: 'normal',
            size: { id: 'size-c', approxWeightGrams: null, tag: null },
            cutting: null,
            exclusions: [],
            cook: line.cookDishId === null ? null : cook,
          } as unknown as LineQuote['product'],
        })),
      );
    },
  } as unknown as PricingService;
  const products = {
    execute: () =>
      Promise.resolve({ product: { cuttings: [], packagings: [] } }),
  } as unknown as GetPublicProductUseCase;
  return {
    catalog: new PricingServiceOccasionCatalog(products, pricing),
    asked,
  };
}

const line = (cookDishId: string | null): OccasionLineChoice => ({
  productId: 'product-c',
  sizeId: 'size-c',
  quantity: 3,
  cuttingStyleId: null,
  packaging: null,
  exclusionItemIds: [],
  cookDishId,
});

describe('PricingServiceOccasionCatalog.priceLines', () => {
  it('prices the line with its cook dish (#122 B3), keeping the cook extra apart from the unit', async () => {
    const { catalog, asked } = catalogWith(MANDI);
    const [quote] = await catalog.priceLines([line(MANDI.id)]);
    expect(asked).toEqual([expect.objectContaining({ cookDishId: MANDI.id })]);
    expect(quote).toMatchObject({ refusal: null, names: { cookDish: MANDI } });
    expect(quote?.unit.halalas).toBe(90_000);
    expect(quote?.cookExtra.halalas).toBe(6_000);
  });

  it('refuses COOK_OPTION_INVALID for a dish the product does not offer', async () => {
    const { catalog } = catalogWith(null);
    const [quote] = await catalog.priceLines([line('dish-other')]);
    expect(quote?.refusal).toBe('COOK_OPTION_INVALID');
  });
});
