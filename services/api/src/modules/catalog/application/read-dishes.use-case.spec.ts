import { Money } from '@common/money/money';
import { buildCatalogUseCases } from './catalog-use-cases.fake';
import { UNKNOWN, seedDish } from './catalog-test-data.fake';

describe('ReadDishesUseCase', () => {
  it('names the dishes asked for with their cost, active or not, leaving unknown ids out', async () => {
    const kit = buildCatalogUseCases();
    const mandi = await seedDish(kit, 'مندي');
    const kabsa = await seedDish(kit, 'كبسة', false);

    const read = await kit.readDishes.execute([mandi, kabsa, UNKNOWN]);

    expect(read).toEqual(
      expect.arrayContaining([
        {
          id: mandi,
          name: { ar: 'مندي', en: 'مندي' },
          servesPeople: 4,
          cost: Money.of(9_000),
          isActive: true,
        },
        {
          id: kabsa,
          name: { ar: 'كبسة', en: 'كبسة' },
          servesPeople: 4,
          cost: Money.of(9_000),
          isActive: false,
        },
      ]),
    );
    expect(read).toHaveLength(2);
  });
});
