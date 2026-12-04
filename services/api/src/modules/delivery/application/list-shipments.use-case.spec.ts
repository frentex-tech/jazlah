import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ListShipmentsUseCase } from './list-shipments.use-case';
it('paginates and filters only a vendor own shipments', async () => {
  const repository = new InMemoryShipmentRepository();
  await repository.seed();
  await repository.seed();
  await repository.seed({ vendorId: 'other' });
  const useCase = new ListShipmentsUseCase(repository);
  const first = await useCase.execute(
    { vendorId: 'vendor-1' },
    { limit: 1, cursor: null },
  );
  expect(first.items).toHaveLength(1);
  expect(first.nextCursor).not.toBeNull();
  const next = await useCase.execute(
    { vendorId: 'vendor-1' },
    { limit: 1, cursor: first.nextCursor },
  );
  expect(next.items).toHaveLength(1);
  expect(next.items[0].id).not.toBe(first.items[0].id);
  expect(next.nextCursor).toBeNull();
  expect(
    (
      await useCase.execute(
        { vendorId: 'other', orderId: 'missing' },
        { limit: 20, cursor: null },
      )
    ).items,
  ).toEqual([]);
});
