import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ReadOrderDeliveryEventsUseCase } from './read-order-delivery-events.use-case';

describe('ReadOrderDeliveryEventsUseCase', () => {
  it('reports each courier assigned, and a later shipment as a reschedule by whoever cancelled the first', async () => {
    const repository = new InMemoryShipmentRepository();
    const first = await repository.seed({ orderId: 'order-1' });
    await repository.change(first.id, 'assigned', 'admin-1', {
      courierName: 'أبو فهد',
      courierPhone: '+966500000009',
    });
    await repository.change(first.id, 'cancelled', 'admin-2');
    const second = await repository.seed({ orderId: 'order-1' });
    await repository.change(second.id, 'assigned', 'vendor-user', {
      courierName: 'سالم',
      courierPhone: '+966500000008',
    });
    await repository.seed({ orderId: 'order-2' });

    const events = await new ReadOrderDeliveryEventsUseCase(
      repository,
    ).deliveryEventsOf('order-1');

    expect(
      events.map(({ kind, detail, actorId }) => [kind, detail, actorId]),
    ).toEqual([
      ['courier_assigned', 'أبو فهد', 'admin-1'],
      ['delivery_rescheduled', null, 'admin-2'],
      ['courier_assigned', 'سالم', 'vendor-user'],
    ]);
  });

  it('reports nothing for an order without a shipment (pickup)', async () => {
    expect(
      await new ReadOrderDeliveryEventsUseCase(
        new InMemoryShipmentRepository(),
      ).deliveryEventsOf('pickup-order'),
    ).toEqual([]);
  });
});
