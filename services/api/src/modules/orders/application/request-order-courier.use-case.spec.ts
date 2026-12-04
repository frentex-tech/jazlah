import type { AfterCommitCallback } from '@infra/database/after-commit-callback.type';
import * as afterCommit from '@infra/database/run-after-commit';
import { RequestOrderCourierUseCase } from './request-order-courier.use-case';
import { vendorOperationTestKit } from './vendor-operation-test-kit.fake';
const VENDOR = { type: 'vendor', id: 'staff', vendorId: 'vendor-1' } as const;
describe('RequestOrderCourierUseCase', () => {
  afterEach(() => jest.restoreAllMocks());
  it('audits an own ready delivery and defers the admin realtime alert without a status change', async () => {
    const deferred: AfterCommitCallback[] = [];
    jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
      deferred.push(callback);
    });
    const kit = await vendorOperationTestKit({
      status: 'ready',
      fulfilment: 'delivery',
    });
    const emitted: unknown[] = [];
    const useCase = new RequestOrderCourierUseCase(
      kit.transactions,
      kit.scope,
      kit.audit,
      {
        emitTo: (room, event, payload) => {
          emitted.push({ room, event, payload });
        },
      },
    );
    expect(await useCase.execute(kit.order.id, VENDOR)).toEqual(kit.order);
    expect(kit.audit.rows).toHaveLength(1);
    expect(kit.published).toEqual([]);
    expect(kit.orders.saved[0].history).toHaveLength(1);
    expect(emitted).toEqual([]);
    expect(deferred).toHaveLength(1);
    await deferred[0]();
    expect(emitted).toEqual([
      {
        room: 'admin:orders',
        event: 'order.updated',
        payload: {
          orderId: kit.order.id,
          status: 'ready',
          action: 'courier_requested',
        },
      },
    ]);
    expect(kit.locks).toEqual([
      { id: kit.order.id, vendorId: 'vendor-1', inTransaction: true },
    ]);
  });
  it('rejects unready orders, pickup and cross-vendor access with no alert or audit', async () => {
    const deferred: AfterCommitCallback[] = [];
    jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
      deferred.push(callback);
    });
    for (const options of [
      { status: 'new', fulfilment: 'delivery' },
      { status: 'confirmed', fulfilment: 'delivery' },
      { status: 'pending_payment', fulfilment: 'delivery' },
      { status: 'ready', fulfilment: 'pickup' },
    ] as const) {
      const kit = await vendorOperationTestKit(options);
      const useCase = new RequestOrderCourierUseCase(
        kit.transactions,
        kit.scope,
        kit.audit,
        { emitTo: () => undefined },
      );
      await expect(useCase.execute(kit.order.id, VENDOR)).rejects.toMatchObject(
        { code: 'ORDER_TRANSITION_NOT_ALLOWED' },
      );
      expect(kit.audit.rows).toEqual([]);
    }
    const kit = await vendorOperationTestKit({
      status: 'ready',
      fulfilment: 'delivery',
    });
    await expect(
      new RequestOrderCourierUseCase(kit.transactions, kit.scope, kit.audit, {
        emitTo: () => undefined,
      }).execute(kit.order.id, { ...VENDOR, vendorId: 'other' }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(deferred).toEqual([]);
  });
});
