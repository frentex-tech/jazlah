import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { FindShipmentUseCase } from './find-shipment.use-case';
it('finds only the owning vendor shipment and hides unknown/foreign IDs identically', async () => {
  const repository = new InMemoryShipmentRepository();
  const row = await repository.seed();
  const useCase = new FindShipmentUseCase(repository);
  expect(await useCase.execute(row.id, 'vendor-1')).toEqual(row);
  await expect(useCase.execute(row.id, 'other')).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
  await expect(useCase.execute('missing')).rejects.toMatchObject({
    code: 'NOT_FOUND',
  });
});
