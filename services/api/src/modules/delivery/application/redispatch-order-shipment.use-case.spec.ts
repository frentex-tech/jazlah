import type { AfterCommitCallback } from '@infra/database/after-commit-callback.type';
import * as afterCommit from '@infra/database/run-after-commit';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { RedispatchOrderShipmentUseCase } from './redispatch-order-shipment.use-case';

describe('RedispatchOrderShipmentUseCase', () => {
  afterEach(() => jest.restoreAllMocks());

  function setUp() {
    const deferred: AfterCommitCallback[] = [];
    jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
      deferred.push(callback);
    });
    const repository = new InMemoryShipmentRepository();
    const dispatched: string[] = [];
    const useCase = new RedispatchOrderShipmentUseCase(repository, {
      execute: (id: string) => {
        dispatched.push(id);
        return Promise.resolve();
      },
    });
    return { deferred, repository, dispatched, useCase };
  }

  it('dispatches an undispatched shipment again, only after the commit', async () => {
    const { deferred, repository, dispatched, useCase } = setUp();
    const shipment = await repository.seed({ orderId: 'order-1' });

    await useCase.execute('order-1');

    expect(dispatched).toEqual([]);
    for (const callback of deferred) await callback();
    expect(dispatched).toEqual([shipment.id]);
  });

  it('does nothing once dispatched, or without an active shipment', async () => {
    const { deferred, repository, useCase } = setUp();
    const shipment = await repository.seed({ orderId: 'order-1' });
    await repository.recordDispatch(shipment.id, 'ext-1');

    await useCase.execute('order-1');
    await useCase.execute('order-without-shipment');

    expect(deferred).toEqual([]);
  });
});
