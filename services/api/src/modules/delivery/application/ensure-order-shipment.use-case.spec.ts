import { Money } from '@common/money/money';
import type { AfterCommitCallback } from '@infra/database/after-commit-callback.type';
import * as afterCommit from '@infra/database/run-after-commit';
import { DeliveryProviderService } from '@integrations/delivery';
import { FakeDeliveryProvider } from '@integrations/delivery/testing';
import type { Order } from '@modules/orders';
import { InMemoryShipmentRepository } from '../domain/fakes/in-memory-shipment.repository.fake';
import { DispatchShipmentUseCase } from './dispatch-shipment.use-case';
import { EnsureOrderShipmentUseCase } from './ensure-order-shipment.use-case';

function order(overrides: Partial<Order> = {}): Order {
  return {
    history: [],
    id: 'order-1',
    vendorId: 'vendor-1',
    status: 'ready',
    fulfilment: 'delivery',
    paymentMethod: 'cod',
    total: Money.of(12_345),
    wallet: Money.zero(),
    walletRestored: Money.zero(),
    vendor: {
      name: { ar: 'المتجر', en: 'Store' },
      phone: null,
      city: 'Makkah',
      location: { latitude: 21.4, longitude: 39.8 },
      logoUrl: null,
    },
    customer: { name: 'Customer', phone: '+966500000001' },
    address: {
      label: 'Home',
      location: { latitude: 21.6, longitude: 39.9 },
      city: 'Makkah',
      district: null,
      street: null,
      building: null,
      shortNationalAddress: null,
      driverInstructions: 'Gate',
    },
    ...overrides,
  } as Order;
}

describe('EnsureOrderShipmentUseCase', () => {
  const deferred: AfterCommitCallback[] = [];
  beforeEach(() => {
    deferred.length = 0;
    jest.spyOn(afterCommit, 'runAfterCommit').mockImplementation((callback) => {
      deferred.push(callback);
    });
  });
  afterEach(() => jest.restoreAllMocks());

  function build() {
    const shipments = new InMemoryShipmentRepository();
    const provider = new FakeDeliveryProvider('manual');
    const providers = new DeliveryProviderService(
      { activeProvider: 'manual' },
      [provider],
    );
    const execute = jest
      .fn<Promise<void>, [string]>()
      .mockResolvedValue(undefined);
    const useCase = new EnsureOrderShipmentUseCase(shipments, providers, {
      execute,
    } as unknown as DispatchShipmentUseCase);
    return { shipments, provider, execute, useCase };
  }

  it('stores one ready delivery with immutable snapshots and defers dispatch until commit', async () => {
    const { shipments, execute, useCase } = build();
    await useCase.apply(order());
    await useCase.apply(order());
    expect(shipments.saved).toHaveLength(1);
    expect(shipments.saved[0]).toMatchObject({
      orderId: 'order-1',
      vendorId: 'vendor-1',
      provider: 'manual',
      attempts: 1,
      codAmountHalalas: 12_345,
      pickupPoint: { kind: 'vendor', name: 'المتجر', latitude: 21.4 },
      deliveryAddress: { name: 'Customer', instructions: 'Gate' },
    });
    expect(execute).not.toHaveBeenCalled();
    expect(deferred).toHaveLength(1);
    await deferred[0]();
    expect(execute).toHaveBeenCalledWith(shipments.saved[0].id);
  });

  it('collects in cash only what the wallet part has not paid', async () => {
    const { shipments, useCase } = build();
    await useCase.apply(
      order({ total: Money.of(7_634), wallet: Money.of(1_500) }),
    );
    expect(shipments.saved[0]?.codAmountHalalas).toBe(6_134);
  });

  it('collects the whole total when the wallet part was given back', async () => {
    const { shipments, useCase } = build();
    await useCase.apply(
      order({
        total: Money.of(7_634),
        wallet: Money.of(1_500),
        walletRestored: Money.of(1_500),
      }),
    );
    expect(shipments.saved[0]?.codAmountHalalas).toBe(7_634);
  });

  it.each(['pending_payment', 'new', 'confirmed', 'preparing'] as const)(
    'never dispatches an order in %s',
    async (status) => {
      const { shipments, useCase } = build();
      await useCase.apply(order({ status }));
      expect(shipments.saved).toEqual([]);
      expect(deferred).toEqual([]);
    },
  );

  it('does not create pickup shipments and records zero COD for online-paid delivery', async () => {
    const { shipments, useCase } = build();
    await useCase.apply(order({ fulfilment: 'pickup' }));
    expect(shipments.saved).toEqual([]);
    await useCase.apply(order({ paymentMethod: 'card' }));
    expect(shipments.saved[0].codAmountHalalas).toBe(0);
  });

  it('collects an occasion order’s cash part (Ex C: the balance in cash), nothing without one', async () => {
    const { shipments, useCase } = build();
    await useCase.apply(
      order({
        paymentMethod: 'card',
        orderType: 'occasion',
        total: Money.of(290_500),
        codPart: Money.of(217_875),
      }),
    );
    expect(shipments.saved[0].codAmountHalalas).toBe(217_875);
    const other = build();
    await other.useCase.apply(
      order({
        paymentMethod: 'card',
        orderType: 'occasion',
        codPart: Money.zero(),
      }),
    );
    expect(other.shipments.saved[0].codAmountHalalas).toBe(0);
  });

  it('refuses a ready delivery without a delivery snapshot', async () => {
    const { shipments, useCase } = build();
    await expect(useCase.apply(order({ address: null }))).rejects.toMatchObject(
      { code: 'CONFLICT' },
    );
    expect(shipments.saved).toEqual([]);
    expect(deferred).toEqual([]);
  });

  it('cancels the active shipment on order cancellation using its recorded provider after commit', async () => {
    const { shipments, provider, useCase } = build();
    const shipment = await shipments.seed();
    await useCase.apply(order({ status: 'cancelled' }));
    expect(await shipments.find(shipment.id)).toMatchObject({
      status: 'cancelled',
      active: false,
    });
    expect(provider.cancellations).toEqual([]);
    await deferred[0]();
    expect(provider.cancellations).toEqual([shipment.id]);
  });

  it('numbers a replacement after a cancelled shipment rather than reusing its identity', async () => {
    const { shipments, useCase } = build();
    const first = await shipments.seed();
    await shipments.change(first.id, 'cancelled', 'admin-1');
    await useCase.apply(order());
    expect(shipments.saved).toHaveLength(2);
    expect(shipments.saved[1]).toMatchObject({ attempts: 2, active: true });
    expect(shipments.saved[1].id).not.toBe(first.id);
  });
  it('mirrors generic order logistics facts and records delivered COD exactly once', async () => {
    const { shipments, useCase } = build();
    const shipment = await shipments.seed();
    for (const status of [
      'picked_up',
      'out_for_delivery',
      'delivery_failed',
      'out_for_delivery',
      'delivered',
    ] as const)
      await useCase.apply(order({ status }));
    await expect(
      useCase.apply(order({ status: 'delivered' })),
    ).rejects.toMatchObject({ code: 'ORDER_SHIPMENT_REQUIRED' });
    expect(await shipments.find(shipment.id)).toMatchObject({
      status: 'delivered',
      active: false,
    });
    expect(shipments.collections).toMatchObject([
      { shipmentId: shipment.id, amountHalalas: 1001 },
    ]);
    expect((await shipments.outstanding()).totalHalalas).toBe(1001);
  });
  it.each([
    'picked_up',
    'out_for_delivery',
    'delivered',
    'delivery_failed',
    'returned',
  ] as const)(
    'rejects delivery %s without an active shipment, including after cancellation',
    async (status) => {
      const { shipments, useCase } = build();
      await expect(useCase.apply(order({ status }))).rejects.toMatchObject({
        code: 'ORDER_SHIPMENT_REQUIRED',
      });
      const shipment = await shipments.seed();
      await shipments.change(shipment.id, 'cancelled', 'admin');
      await expect(useCase.apply(order({ status }))).rejects.toMatchObject({
        code: 'ORDER_SHIPMENT_REQUIRED',
      });
      expect(shipments.collections).toEqual([]);
      expect(deferred).toEqual([]);
      await expect(
        useCase.apply(order({ status, fulfilment: 'pickup' })),
      ).resolves.toBeUndefined();
    },
  );
});
