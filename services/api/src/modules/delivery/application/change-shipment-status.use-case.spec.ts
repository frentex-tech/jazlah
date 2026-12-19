import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { TransactionRunner } from '@infra/database/transaction-runner';
const transactions = {
  run: <T>(work: () => Promise<T>) => work(),
} as TransactionRunner;
import {
  LockOrderUseCase,
  type Order,
  type TransitionOrderUseCase,
} from '@modules/orders';
import { DeliveryProviderService } from '@integrations/delivery';
import { FakeDeliveryProvider } from '@integrations/delivery/testing';
import { ChangeShipmentStatusUseCase } from './change-shipment-status.use-case';
const ADMIN = { type: 'admin', id: 'admin' } as const;
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
function build() {
  const repository = new InMemoryShipmentRepository();
  const audit = new InMemoryAuditLog();
  let status: Order['status'] = 'ready';
  const lock = new LockOrderUseCase({
    lockForWrite: () => Promise.resolve({ id: 'order-1', status } as Order),
  });
  const execute = jest.fn((_id: string, to: Order['status']) => {
    status = to;
    return Promise.resolve({ id: 'order-1', status } as Order);
  });
  const provider = new FakeDeliveryProvider('manual');
  const useCase = new ChangeShipmentStatusUseCase(
    repository,
    transactions,
    lock,
    { execute } as unknown as TransitionOrderUseCase,
    audit as unknown as AuditLogWriter,
    new DeliveryProviderService({ activeProvider: 'manual' }, [provider]),
  );
  return { repository, audit, execute, useCase };
}
describe('ChangeShipmentStatusUseCase', () => {
  it('maps every successful move through orders and collects COD once on duplicate delivery', async () => {
    const kit = build();
    const row = await kit.repository.seed();
    await kit.repository.change(row.id, 'assigned', 'admin', {
      courierName: 'Courier',
      courierPhone: '+966500000001',
    });
    for (const status of ['picked_up', 'in_transit', 'delivered'] as const)
      await kit.useCase.execute(row.id, status, VENDOR);
    await kit.useCase.execute(row.id, 'delivered', VENDOR);
    expect(kit.execute.mock.calls.map((call) => call[1])).toEqual([
      'picked_up',
      'out_for_delivery',
      'delivered',
    ]);
    expect(kit.repository.collections).toMatchObject([
      { shipmentId: row.id, amountHalalas: 1001 },
    ]);
    expect(kit.audit.rows).toHaveLength(3);
  });
  it('rejects skipping, unknown and cross-vendor moves without side effects', async () => {
    const kit = build();
    const row = await kit.repository.seed();
    await expect(
      kit.useCase.execute(row.id, 'delivered', ADMIN),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(
      kit.useCase.execute(row.id, 'picked_up', {
        ...VENDOR,
        vendorId: 'other',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      kit.useCase.execute('missing', 'assigned', ADMIN),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      kit.useCase.execute(row.id, 'assigned', ADMIN),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(kit.execute).not.toHaveBeenCalled();
    expect(kit.audit.rows).toEqual([]);
  });
  it('allows admin retries and returns but denies vendors', async () => {
    const kit = build();
    const row = await kit.repository.seed();
    await kit.repository.change(row.id, 'assigned', 'admin', {
      courierName: 'Courier',
      courierPhone: '+966500000001',
    });
    for (const status of ['picked_up', 'in_transit', 'failed'] as const)
      await kit.useCase.execute(row.id, status, ADMIN);
    await expect(
      kit.useCase.execute(row.id, 'in_transit', VENDOR),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    await expect(
      kit.useCase.execute(row.id, 'returned', VENDOR),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
    await kit.useCase.execute(row.id, 'in_transit', ADMIN);
    await kit.useCase.execute(row.id, 'failed', ADMIN);
    await kit.useCase.execute(row.id, 'returned', ADMIN);
    expect((await kit.repository.find(row.id))!.active).toBe(false);
    await expect(
      kit.useCase.execute(row.id, 'in_transit', ADMIN),
    ).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});
