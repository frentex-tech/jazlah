import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
const transactions = {
  run: <T>(work: () => Promise<T>) => work(),
} as TransactionRunner;
import { ReadCodOutstandingUseCase } from './read-cod-outstanding.use-case';
describe('ReadCodOutstandingUseCase', () => {
  it('reports only delivered COD cash, keeps pending batches outstanding and removes settled batches', async () => {
    const repository = new InMemoryShipmentRepository();
    const useCase = new ReadCodOutstandingUseCase(repository, transactions);
    expect(await useCase.execute()).toEqual({ items: [], totalHalalas: 0 });
    const paid = await repository.seed({ codAmountHalalas: 0 });
    const cod = await repository.seed({ codAmountHalalas: 1001 });
    await repository.seed({ codAmountHalalas: 2000 });
    await repository.change(paid.id, 'delivered', 'admin');
    await repository.change(cod.id, 'delivered', 'admin');
    expect((await useCase.execute()).totalHalalas).toBe(1001);
    const batch = await repository.createSettlement({
      provider: 'manual',
      reference: 'batch',
      period: 'period',
      shipmentIds: [cod.id],
    });
    expect((await useCase.execute()).totalHalalas).toBe(1001);
    await repository.settle(batch.id);
    expect((await useCase.execute()).totalHalalas).toBe(0);
  });
});
