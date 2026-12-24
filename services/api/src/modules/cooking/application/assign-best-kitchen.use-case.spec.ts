import { AssignBestKitchenUseCase } from './assign-best-kitchen.use-case';
import { buildCookingKit } from './cooking-test-kit.fake';

const need = {
  zoneId: 'zone-1',
  point: { latitude: 24.7, longitude: 46.7 },
  dishIds: ['dish-1'],
  quantity: 2,
};

describe('AssignBestKitchenUseCase', () => {
  it('books the nearest available kitchen', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'far', latitude: 24.9 });
    kit.kitchens.add({ id: 'near' });

    const kitchen = await new AssignBestKitchenUseCase(kit.kitchens).execute(
      need,
      '2026-12-24',
    );

    expect(kitchen?.id).toBe('near');
    expect(kit.kitchens.bookedOf('near', '2026-12-24')).toBe(2);
  });

  it('answers null, booking nothing, when none fits', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'small', dailyCapacity: 1 });
    expect(
      await new AssignBestKitchenUseCase(kit.kitchens).execute(
        need,
        '2026-12-24',
      ),
    ).toBeNull();
    expect(kit.kitchens.bookedOf('small', '2026-12-24')).toBe(0);
  });

  it('tries `firstId` before nearer kitchens, and the others once it is full', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'near' });
    kit.kitchens.add({ id: 'own', latitude: 24.9, dailyCapacity: 3 });
    const assign = new AssignBestKitchenUseCase(kit.kitchens);

    expect((await assign.execute(need, '2026-12-24', 'own'))?.id).toBe('own');
    expect((await assign.execute(need, '2026-12-24', 'own'))?.id).toBe('near');
  });
});
