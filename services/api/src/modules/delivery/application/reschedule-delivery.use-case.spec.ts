import type { AfterCommitCallback } from '@infra/database/after-commit-callback.type';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DeliveryProviderService } from '@integrations/delivery';
import { FakeDeliveryProvider } from '@integrations/delivery/testing';
import {
  LockOrderUseCase,
  type RescheduleOrderUseCase,
  type Order,
} from '@modules/orders';
import * as afterCommit from '@infra/database/run-after-commit';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import type { DispatchShipmentUseCase } from './dispatch-shipment.use-case';
import { EnsureOrderShipmentUseCase } from './ensure-order-shipment.use-case';
import { RescheduleDeliveryUseCase } from './reschedule-delivery.use-case';

describe('RescheduleDeliveryUseCase', () => {
  afterEach(() => jest.restoreAllMocks());
  it('cancels and replaces the attempt atomically, preserving the order status and deferring provider IO', async () => {
    const deferred: AfterCommitCallback[] = [];
    jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
      deferred.push(callback);
    });
    const repository = new InMemoryShipmentRepository();
    const previous = await repository.seed();
    const provider = new FakeDeliveryProvider('manual');
    const providers = new DeliveryProviderService(
      { activeProvider: 'manual' },
      [provider],
    );
    const order = {
      id: previous.orderId,
      userId: 'customer-1',
      vendorId: previous.vendorId,
      status: 'ready',
      fulfilment: 'delivery',
      paymentMethod: 'card',
      vendor: {
        name: { ar: 'Store' },
        phone: null,
        city: null,
        location: null,
      },
      customer: { name: 'Customer', phone: '+966500000001' },
      address: {
        location: { latitude: 21, longitude: 39 },
        city: null,
        district: null,
        street: null,
        building: null,
        driverInstructions: null,
      },
      fulfilmentDate: '2026-12-08',
    } as Order;
    const lock = new LockOrderUseCase({
      lockForWrite: () => Promise.resolve(order),
    });
    const transactions = {
      run: <T>(work: () => Promise<T>) => work(),
    } as TransactionRunner;
    const reschedule = {
      execute: () =>
        Promise.resolve({ ...order, fulfilmentDate: '2026-12-09' }),
    } as unknown as RescheduleOrderUseCase;
    const dispatch = {
      execute: () => Promise.resolve(),
    } as unknown as DispatchShipmentUseCase;
    const ensure = new EnsureOrderShipmentUseCase(
      repository,
      providers,
      dispatch,
    );
    const audit = new InMemoryAuditLog();
    const facts: { key: string; payload: Record<string, string> }[] = [];
    const outbox = {
      write: (key: string, _topic: string, payload: Record<string, string>) => {
        facts.push({ key, payload });
        return Promise.resolve();
      },
    };
    const useCase = new RescheduleDeliveryUseCase(
      repository,
      transactions,
      lock,
      reschedule,
      ensure,
      providers,
      audit as unknown as AuditLogWriter,
      outbox,
    );
    const replacement = await useCase.execute(order.id, '2026-12-09', {
      type: 'admin',
      id: 'admin',
    });
    expect(replacement).toMatchObject({
      attempts: 2,
      active: true,
      status: 'created',
    });
    expect(await repository.find(previous.id)).toMatchObject({
      active: false,
      status: 'cancelled',
    });
    expect(order.status).toBe('ready');
    expect(provider.cancellations).toEqual([]);
    expect(deferred).toHaveLength(2);
    for (const callback of deferred) await callback();
    expect(provider.cancellations).toEqual([previous.id]);
    expect(audit.rows).toHaveLength(1);
    expect(facts).toEqual([
      {
        key: `order:${order.id}:rescheduled:${replacement?.id}`,
        payload: {
          userId: 'customer-1',
          orderId: order.id,
          kind: 'delivery_rescheduled',
          date: '2026-12-09',
        },
      },
    ]);
  });
});
