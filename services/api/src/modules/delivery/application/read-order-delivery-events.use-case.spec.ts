import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ReadOrderDeliveryEventsUseCase } from './read-order-delivery-events.use-case';

describe('ReadOrderDeliveryEventsUseCase', () => {
  it('reports each courier assigned, and each audited reschedule with its new date (QA H-6)', async () => {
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

    const asked: string[] = [];
    const events = await new ReadOrderDeliveryEventsUseCase(repository, {
      entriesOf: (orderId, action) => {
        asked.push(`${orderId} ${action}`);
        return Promise.resolve([
          {
            at: new Date(0),
            actorId: 'admin-2',
            metadata: { fromDate: '2026-12-22', toDate: '2026-12-23' },
          },
        ]);
      },
      entriesOfEntity: () => Promise.resolve([]),
    }).deliveryEventsOf('order-1');

    expect(asked).toEqual(['order-1 delivery.order.rescheduled']);
    expect(
      events.map(({ kind, detail, actorId }) => [kind, detail, actorId]),
    ).toEqual([
      ['delivery_rescheduled', '2026-12-23', 'admin-2'],
      ['courier_assigned', 'أبو فهد', 'admin-1'],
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
