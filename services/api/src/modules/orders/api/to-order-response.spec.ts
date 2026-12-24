import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { toOrderResponse } from './to-order-response';

describe('toOrderResponse', () => {
  it('hides `ready` from an order with a cooking job, whatever the kitchens flag (D-4)', async () => {
    const order = await placeTestOrder(new InMemoryOrderRepository(), {
      number: 'JZ-261224-0001',
      status: 'preparing',
      at: new Date('2026-12-24T08:00:00.000Z'),
    });

    expect(toOrderResponse(order, 'admin').allowedTransitions).toContain(
      'ready',
    );
    // The flag off: no cookingJob shown, the job still there.
    expect(
      toOrderResponse(order, 'admin', null, null, {
        cookingJob: null,
        hasJob: true,
      }).allowedTransitions,
    ).not.toContain('ready');
  });
});
