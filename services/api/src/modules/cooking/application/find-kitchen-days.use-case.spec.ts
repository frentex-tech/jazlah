import { buildCookingKit } from './cooking-test-kit.fake';
import { FindKitchenDaysUseCase } from './find-kitchen-days.use-case';

const dates = ['2026-12-24', '2026-12-25'];
const dishes = [{ dishId: 'dish-1', quantity: 2 }];
const point = { latitude: 24.7, longitude: 46.7 };

function setUp(enabled = true) {
  const kit = buildCookingKit();
  kit.kitchens.add({ id: 'k1', dailyCapacity: 3 });
  kit.kitchens.loads.set('k1|2026-12-25', 2);
  return {
    ...kit,
    useCase: new FindKitchenDaysUseCase(kit.kitchens, kit.coverage, {
      isEnabled: () => Promise.resolve(enabled),
    }),
  };
}

describe('FindKitchenDaysUseCase', () => {
  it('keeps the days a kitchen fits the dishes, for the point', async () => {
    const { useCase } = setUp();
    expect([
      ...(await useCase.daysWithKitchen({ dishes, point, dates })),
    ]).toEqual(['2026-12-24']);
  });

  it('weighs no zone without a point', async () => {
    const { useCase, kitchens } = setUp();
    kitchens.add({ id: 'k1', zoneIds: [], dailyCapacity: 3 });
    expect([
      ...(await useCase.daysWithKitchen({ dishes, point: null, dates })),
    ]).toEqual(['2026-12-24']);
    expect([
      ...(await useCase.daysWithKitchen({ dishes, point, dates })),
    ]).toEqual([]);
  });

  it('passes every day with the flag off or nothing cooked', async () => {
    expect(
      (await setUp(false).useCase.daysWithKitchen({ dishes, point, dates }))
        .size,
    ).toBe(2);
    expect(
      (await setUp().useCase.daysWithKitchen({ dishes: [], point, dates }))
        .size,
    ).toBe(2);
  });
});
