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

it('filters by any of several statuses and by the order delivery day, both days included', async () => {
  const repository = new InMemoryShipmentRepository();
  const early = await repository.seed();
  const middle = await repository.seed();
  const late = await repository.seed();
  await repository.seed();
  repository.deliveryDates.set(early.orderId, '2026-12-01');
  repository.deliveryDates.set(middle.orderId, '2026-12-02');
  repository.deliveryDates.set(late.orderId, '2026-12-03');
  await repository.change(middle.id, 'assigned', null, {
    courierName: 'Courier',
    courierPhone: '+966500000001',
  });
  await repository.change(late.id, 'failed', null);
  const useCase = new ListShipmentsUseCase(repository);
  const ids = async (
    filter: Parameters<ListShipmentsUseCase['execute']>[0],
  ): Promise<string[]> =>
    (await useCase.execute(filter, { limit: 20, cursor: null })).items
      .map((item) => item.id)
      .sort();

  expect(await ids({ from: '2026-12-01', to: '2026-12-03' })).toEqual(
    [early.id, middle.id, late.id].sort(),
  );
  expect(await ids({ from: '2026-12-02', to: '2026-12-02' })).toEqual([
    middle.id,
  ]);
  expect(await ids({ to: '2026-12-01' })).toEqual([early.id]);
  expect(await ids({ statuses: ['assigned', 'failed'] })).toEqual(
    [middle.id, late.id].sort(),
  );
  expect(await ids({ statuses: ['created'], from: '2026-12-01' })).toEqual([
    early.id,
  ]);
});
