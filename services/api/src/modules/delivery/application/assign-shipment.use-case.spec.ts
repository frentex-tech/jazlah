import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { LockOrderUseCase, type Order } from '@modules/orders';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { AssignShipmentUseCase } from './assign-shipment.use-case';

const ACTOR = { type: 'vendor', id: 'staff-1', vendorId: 'vendor-1' } as const;
const COURIER = { courierName: 'Courier', courierPhone: '+966500000123' };

function build(status: Order['status'] = 'ready') {
  const shipments = new InMemoryShipmentRepository();
  const audit = new InMemoryAuditLog();
  const transactions = {
    run: <T>(work: () => Promise<T>) => work(),
  } as TransactionRunner;
  const lockOrder = new LockOrderUseCase({
    lockForWrite: (_id, vendorId) =>
      Promise.resolve(
        vendorId === undefined || vendorId === 'vendor-1'
          ? ({ id: 'order-1', userId: 'customer-1', status } as Order)
          : null,
      ),
  });
  const facts: { key: string; payload: Record<string, string> }[] = [];
  const outbox = {
    write: (key: string, _topic: string, payload: Record<string, string>) => {
      facts.push({ key, payload });
      return Promise.resolve();
    },
  };
  const useCase = new AssignShipmentUseCase(
    shipments,
    transactions,
    lockOrder,
    audit as unknown as AuditLogWriter,
    outbox,
  );
  return { shipments, audit, useCase, facts };
}

describe('AssignShipmentUseCase', () => {
  it('assigns an own ready shipment once, audits it and tells the customer who is coming', async () => {
    const { shipments, audit, useCase, facts } = build();
    const shipment = await shipments.seed();
    const assigned = await useCase.execute(shipment.id, COURIER, ACTOR);
    expect(assigned).toMatchObject({ status: 'assigned', ...COURIER });
    const repeated = await useCase.execute(shipment.id, COURIER, ACTOR);
    expect(repeated.history).toHaveLength(2);
    expect(audit.rows).toHaveLength(1);
    expect(facts).toEqual([
      {
        key: `shipment:${shipment.id}:assigned:2`,
        payload: {
          userId: 'customer-1',
          orderId: 'order-1',
          kind: 'courier_assigned',
          courierName: 'Courier',
        },
      },
    ]);
  });

  it('refuses foreign and unknown shipments without writing an audit row', async () => {
    const { shipments, audit, useCase } = build();
    const shipment = await shipments.seed({ vendorId: 'vendor-2' });
    await expect(
      useCase.execute(shipment.id, COURIER, ACTOR),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    await expect(
      useCase.execute('missing', COURIER, ACTOR),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(audit.rows).toEqual([]);
  });

  it.each(['pending_payment', 'preparing', 'delivered'] as const)(
    'refuses assignment while order is %s',
    async (status) => {
      const { shipments, useCase } = build(status);
      const shipment = await shipments.seed();
      await expect(
        useCase.execute(shipment.id, COURIER, ACTOR),
      ).rejects.toMatchObject({ code: ErrorCode.CONFLICT });
      expect((await shipments.find(shipment.id))!.status).toBe('created');
    },
  );

  it('refuses inactive shipments and shipments already picked up', async () => {
    const { shipments, useCase } = build();
    const first = await shipments.seed();
    await shipments.change(first.id, 'cancelled', null);
    await expect(useCase.execute(first.id, COURIER, ACTOR)).rejects.toEqual(
      new AppError(ErrorCode.CONFLICT),
    );
    const second = await shipments.seed({ orderId: 'order-2' });
    await shipments.change(second.id, 'picked_up', null);
    await expect(
      useCase.execute(second.id, COURIER, ACTOR),
    ).rejects.toMatchObject({ code: ErrorCode.CONFLICT });
  });
});
