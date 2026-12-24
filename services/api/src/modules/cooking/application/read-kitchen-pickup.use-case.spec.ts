import { buildCookingKit } from './cooking-test-kit.fake';
import { ReadKitchenPickupUseCase } from './read-kitchen-pickup.use-case';

describe('ReadKitchenPickupUseCase', () => {
  it('answers the job’s kitchen as the pickup point, and null without one', async () => {
    const kit = buildCookingKit();
    kit.kitchens.add({ id: 'k1' });
    kit.jobs.seed({
      orderId: 'order-1',
      status: 'ready',
      kitchen: { id: 'k1', name: { ar: 'م', en: 'K' } },
    });
    kit.jobs.seed({ orderId: 'order-2' });
    const useCase = new ReadKitchenPickupUseCase(kit.jobs, kit.kitchens);

    expect(await useCase.kitchenPickupOf('order-1')).toEqual({
      id: 'k1',
      name: 'مطبخ k1',
      phone: '+966551234567',
      latitude: 24.7,
      longitude: 46.7,
      address: 'طريق الملك فهد',
    });
    expect(await useCase.kitchenPickupOf('order-2')).toBeNull();
    expect(await useCase.kitchenPickupOf('order-3')).toBeNull();
  });
});
