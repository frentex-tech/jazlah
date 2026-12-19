import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { ReadCodTotalsUseCase } from './read-cod-totals.use-case';

const transactions = {
  run: <T>(work: () => Promise<T>) => work(),
} as TransactionRunner;

describe('ReadCodTotalsUseCase', () => {
  it('sums the cash collected in the Riyadh days and the part settled', async () => {
    const repository = new InMemoryShipmentRepository();
    const useCase = new ReadCodTotalsUseCase(repository, transactions);
    const a = await repository.seed({ codAmountHalalas: 1000 });
    const b = await repository.seed({ codAmountHalalas: 2500 });
    await repository.change(a.id, 'delivered', 'admin');
    await repository.change(b.id, 'delivered', 'admin');
    const batch = await repository.createSettlement({
      provider: 'manual',
      reference: 'batch',
      period: 'period',
      shipmentIds: [a.id],
    });
    await repository.settle(batch.id);
    const day = repository.collections[0]?.createdAt ?? new Date(0);
    const riyadhDay = new Date(day.getTime() + 3 * 3_600_000)
      .toISOString()
      .slice(0, 10);

    expect(await useCase.execute(riyadhDay, riyadhDay)).toEqual({
      shipments: 2,
      collectedHalalas: 3500,
      settledHalalas: 1000,
    });
    expect(await useCase.execute('2000-01-01', '2000-01-01')).toEqual({
      shipments: 0,
      collectedHalalas: 0,
      settledHalalas: 0,
    });
  });
});
