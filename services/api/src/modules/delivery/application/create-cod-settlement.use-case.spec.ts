import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { TransactionRunner } from '@infra/database/transaction-runner';
const transactions = {
  run: <T>(work: () => Promise<T>) => work(),
} as TransactionRunner;
import { CreateCodSettlementUseCase } from './create-cod-settlement.use-case';
describe('CreateCodSettlementUseCase', () => {
  it('creates an exact batch once, reserves its cash and audits it', async () => {
    const repository = new InMemoryShipmentRepository();
    const audit = new InMemoryAuditLog();
    const useCase = new CreateCodSettlementUseCase(
      repository,
      transactions,
      audit as unknown as AuditLogWriter,
    );
    const first = await repository.seed({ codAmountHalalas: 1001 });
    const second = await repository.seed({ codAmountHalalas: 1 });
    await repository.change(first.id, 'delivered', 'admin');
    await repository.change(second.id, 'delivered', 'admin');
    const input = {
      provider: 'manual',
      reference: 'batch-1',
      period: '2026-12',
      shipmentIds: [first.id, second.id],
    };
    expect(await useCase.execute(input, 'admin')).toMatchObject({
      totalHalalas: 1002,
      status: 'pending',
    });
    expect(audit.rows).toHaveLength(1);
    await expect(
      useCase.execute({ ...input, reference: 'batch-2' }, 'admin'),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(repository.collections).toHaveLength(2);
  });
  it('refuses uncollected, unpaid, unknown or cross-provider selections without audit', async () => {
    const repository = new InMemoryShipmentRepository();
    const audit = new InMemoryAuditLog();
    const useCase = new CreateCodSettlementUseCase(
      repository,
      transactions,
      audit as unknown as AuditLogWriter,
    );
    const row = await repository.seed();
    const input = {
      provider: 'manual',
      reference: 'batch',
      period: 'period',
      shipmentIds: [row.id],
    };
    await expect(useCase.execute(input, 'admin')).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    await expect(
      useCase.execute({ ...input, shipmentIds: ['missing'] }, 'admin'),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await repository.change(row.id, 'delivered', 'admin');
    await expect(
      useCase.execute({ ...input, provider: 'other' }, 'admin'),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(audit.rows).toEqual([]);
  });
});
