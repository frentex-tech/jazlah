import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { DeliveryProviderService } from '@integrations/delivery';
import { FakeDeliveryProvider } from '@integrations/delivery/testing';
import type { LockOrderUseCase } from '@modules/orders';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { DispatchShipmentUseCase } from './dispatch-shipment.use-case';

function build() {
  const shipments = new InMemoryShipmentRepository();
  const active = new FakeDeliveryProvider('manual');
  const recorded = new FakeDeliveryProvider('recorded');
  const providers = new DeliveryProviderService({ activeProvider: 'manual' }, [
    active,
    recorded,
  ]);
  let inTransaction = false;
  const transactions = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      inTransaction = true;
      try {
        return await work();
      } finally {
        inTransaction = false;
      }
    },
  } as TransactionRunner;
  const execute = jest.fn().mockResolvedValue({ id: 'order-1' });
  const useCase = new DispatchShipmentUseCase(
    shipments,
    providers,
    transactions,
    { execute } as unknown as LockOrderUseCase,
  );
  return {
    shipments,
    active,
    recorded,
    execute,
    useCase,
    inTransaction: () => inTransaction,
  };
}

describe('DispatchShipmentUseCase', () => {
  it('claims under the order lock and calls the recorded provider outside the transaction once', async () => {
    const context = build();
    const shipment = await context.shipments.seed({ provider: 'recorded' });
    const create = context.recorded.createShipment.bind(context.recorded);
    jest
      .spyOn(context.recorded, 'createShipment')
      .mockImplementation((input) => {
        expect(context.inTransaction()).toBe(false);
        expect(context.execute).toHaveBeenCalledWith(shipment.orderId);
        return create(input);
      });
    await context.useCase.execute(shipment.id);
    await context.useCase.execute(shipment.id);
    expect(context.recorded.creates).toHaveLength(1);
    expect(context.active.creates).toEqual([]);
    expect(await context.shipments.find(shipment.id)).toMatchObject({
      externalId: `recorded:${shipment.id}`,
    });
  });

  it('queries the same provider after an ambiguous create and never creates blindly again', async () => {
    const { shipments, recorded, active, useCase } = build();
    const shipment = await shipments.seed({ provider: 'recorded' });
    recorded.failure = new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    await expect(useCase.execute(shipment.id)).rejects.toMatchObject({
      code: ErrorCode.SERVICE_UNAVAILABLE,
    });
    await useCase.execute(shipment.id);
    expect(recorded.creates).toHaveLength(1);
    expect(recorded.statusQueries).toEqual([shipment.id]);
    expect(active.creates).toEqual([]);
    expect(await shipments.find(shipment.id)).toMatchObject({
      dispatchedAt: null,
    });
  });

  it('ignores missing and inactive shipments', async () => {
    const { shipments, active, useCase } = build();
    await useCase.execute('missing');
    const shipment = await shipments.seed();
    await shipments.change(shipment.id, 'cancelled', null);
    await useCase.execute(shipment.id);
    expect(active.creates).toEqual([]);
    expect(active.statusQueries).toEqual([]);
  });
});
