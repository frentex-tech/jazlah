import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ReadCollectedCashUseCase } from './read-collected-cash.use-case';

describe('ReadCollectedCashUseCase', () => {
  it('sums the cash collected over the order’s shipments only', async () => {
    const shipments = new InMemoryShipmentRepository();
    const at = new Date('2026-12-20T10:00:00Z');
    shipments.saved.push(
      { id: 's1', orderId: 'order-1' } as never,
      { id: 's2', orderId: 'order-1' } as never,
      { id: 's3', orderId: 'order-2' } as never,
    );
    shipments.collections.push(
      { shipmentId: 's1', amountHalalas: 6_134, createdAt: at },
      { shipmentId: 's3', amountHalalas: 999, createdAt: at },
    );
    const useCase = new ReadCollectedCashUseCase(shipments);

    expect((await useCase.execute('order-1')).halalas).toBe(6_134);
    expect((await useCase.execute('order-3')).halalas).toBe(0);
  });
});
