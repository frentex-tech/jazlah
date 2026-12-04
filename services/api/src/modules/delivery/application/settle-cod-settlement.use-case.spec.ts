import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { TransactionRunner } from '@infra/database/transaction-runner';
const transactions = {
  run: <T>(work: () => Promise<T>) => work(),
} as TransactionRunner;
import { SettleCodSettlementUseCase } from './settle-cod-settlement.use-case';
describe('SettleCodSettlementUseCase', () => {
  it('settles idempotently and never rewrites a collection amount', async () => {
    const repository = new InMemoryShipmentRepository();
    const audit = new InMemoryAuditLog();
    const row = await repository.seed();
    await repository.change(row.id, 'delivered', 'admin');
    const batch = await repository.createSettlement({
      provider: 'manual',
      reference: 'batch',
      period: 'period',
      shipmentIds: [row.id],
    });
    const original = [...repository.collections];
    const useCase = new SettleCodSettlementUseCase(
      repository,
      transactions,
      audit as unknown as AuditLogWriter,
    );
    const settled = await useCase.execute(batch.id, 'admin');
    expect(settled.status).toBe('settled');
    expect(await useCase.execute(batch.id, 'admin')).toEqual(settled);
    expect(repository.collections).toEqual(original);
    expect((await repository.outstanding()).totalHalalas).toBe(0);
    await expect(useCase.execute('missing', 'admin')).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });
});
