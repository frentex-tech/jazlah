import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ReadOrderCourierUseCase } from './read-order-courier.use-case';

describe('ReadOrderCourierUseCase', () => {
  it('answers the courier assigned to the order’s active shipment', async () => {
    const repository = new InMemoryShipmentRepository();
    const row = await repository.seed({ orderId: 'order-1' });
    repository.saved[0] = {
      ...row,
      courierName: 'أبو فهد',
      courierPhone: '+966500000009',
    };

    expect(
      await new ReadOrderCourierUseCase(repository).courierOf('order-1'),
    ).toEqual({ name: 'أبو فهد', phone: '+966500000009' });
  });

  it('answers null before a courier is assigned, and for an order without a shipment', async () => {
    const repository = new InMemoryShipmentRepository();
    await repository.seed({ orderId: 'order-1' });
    const useCase = new ReadOrderCourierUseCase(repository);

    expect(await useCase.courierOf('order-1')).toBeNull();
    expect(await useCase.courierOf('pickup-order')).toBeNull();
  });
});
