import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { EventPublisher } from '@infra/event-bus/event-publisher';
import type { CapacityRequest } from '@modules/scheduling';
import { OrderStatusChangedEvent } from '../domain/events/order-status-changed.event';
import { Money } from '@common/money/money';
import { InMemoryOrderWallet } from '../domain/fakes/in-memory-order-wallet.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import type { OrderRepository } from '../domain/ports/order.repository.port';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';

const ORDER_ID = 'order-1';
const AT = new Date('2026-11-28T12:00:00.000Z');

function build(
  options: {
    releaseFailure?: Error;
    transitionFailure?: Error;
    effectFailure?: Error;
  } = {},
) {
  const orders = new InMemoryOrderRepository();
  let capacity = 1;
  const released: CapacityRequest[] = [];
  const published: unknown[] = [];
  const auditRows: unknown[] = [];
  const effectRows: Order[] = [];
  const effectContexts: boolean[] = [];
  let transactionOpen = false;
  const transaction = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const saved = [...orders.saved];
      const capacityBefore = capacity;
      const auditBefore = [...auditRows];
      const effectsBefore = [...effectRows];
      transactionOpen = true;
      try {
        return await work();
      } catch (error) {
        orders.saved.splice(0, orders.saved.length, ...saved);
        capacity = capacityBefore;
        auditRows.splice(0, auditRows.length, ...auditBefore);
        effectRows.splice(0, effectRows.length, ...effectsBefore);
        throw error;
      } finally {
        transactionOpen = false;
      }
    },
  };

  const repository: Pick<OrderRepository, 'lockForWrite' | 'transition'> = {
    lockForWrite: (id, vendorId) => orders.lockForWrite(id, vendorId),
    transition: async (change) => {
      const order = await orders.transition(change);
      if (options.transitionFailure !== undefined) {
        throw options.transitionFailure;
      }
      return order;
    },
  };
  const capacityService = {
    release: (request: CapacityRequest): Promise<void> => {
      released.push(request);
      capacity -= 1;
      if (options.releaseFailure !== undefined) {
        return Promise.reject(options.releaseFailure);
      }
      return Promise.resolve();
    },
  };
  const events: Pick<EventPublisher, 'publish'> = {
    publish: (eventClass, event) => {
      published.push({ eventClass, event });
    },
  };
  const wallet = new InMemoryOrderWallet();
  const useCase = new TransitionOrderUseCase(
    repository,
    capacityService,
    new FixedClock(AT),
    transaction,
    events,
    {
      write: (entry) => {
        auditRows.push(entry);
        return Promise.resolve();
      },
    },
    new RestoreOrderWalletPartUseCase(orders, wallet, transaction),
    {
      apply: (order) => {
        effectContexts.push(transactionOpen);
        effectRows.push(order);
        if (options.effectFailure !== undefined)
          return Promise.reject(options.effectFailure);
        return Promise.resolve();
      },
    },
  );

  return {
    orders,
    wallet,
    useCase,
    /** The placed order took `halalas` from the customer's wallet. */
    holdWallet(halalas: number) {
      const [order] = orders.saved;
      if (order !== undefined)
        orders.saved[0] = { ...order, wallet: Money.of(halalas) };
    },
    released,
    published,
    auditRows,
    effectRows,
    effectContexts,
    bookings: () => capacity,
    async place(status: 'new' | 'out_for_delivery' = 'new') {
      return placeTestOrder(orders, {
        number: 'JZ-261128-0001',
        status,
        at: new Date('2026-11-28T11:00:00.000Z'),
      });
    },
  };
}

describe('TransitionOrderUseCase', () => {
  it('moves an order and writes one history row and event with the same timestamp', async () => {
    const kit = build();
    await kit.place();

    const order = await kit.useCase.execute(ORDER_ID, 'confirmed', {
      type: 'admin',
      id: 'admin-1',
    });

    expect(order.status).toBe('confirmed');
    expect(order.history).toHaveLength(2);
    expect(order.history[1]).toMatchObject({
      from: 'new',
      to: 'confirmed',
      actorType: 'admin',
      actorId: 'admin-1',
      note: null,
      at: AT,
    });
    expect(kit.published).toEqual([
      {
        eventClass: OrderStatusChangedEvent,
        event: new OrderStatusChangedEvent(
          ORDER_ID,
          'vendor-1',
          'user-1',
          'new',
          'confirmed',
          'admin',
          AT,
          'ready_meat',
        ),
      },
    ]);
    expect(kit.released).toEqual([]);
    expect(kit.auditRows).toEqual([
      {
        actorId: 'admin-1',
        action: 'orders.status.transitioned',
        entity: 'order',
        entityId: ORDER_ID,
        metadata: { from: 'new', to: 'confirmed' },
      },
    ]);
  });

  it('lets the system confirm a new order paid in full from the wallet, but not an admin', async () => {
    const kit = build();
    await placeTestOrder(kit.orders, {
      number: 'JZ-261128-0001',
      status: 'new',
      paymentMethod: 'wallet',
      at: new Date('2026-11-28T11:00:00.000Z'),
    });

    await expect(
      kit.useCase.execute(ORDER_ID, 'confirmed', {
        type: 'admin',
        id: 'admin-1',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.ORDER_TRANSITION_NOT_ALLOWED });
    const order = await kit.useCase.execute(ORDER_ID, 'confirmed', {
      type: 'system',
      id: null,
    });

    expect(order.status).toBe('confirmed');
  });

  it('lets the system confirm a new order with nothing to pay whatever its method, but not a vendor (#1068)', async () => {
    const kit = build();
    const placed = await placeTestOrder(kit.orders, {
      number: 'JZ-261128-0001',
      status: 'new',
      paymentMethod: 'card',
      at: new Date('2026-11-28T11:00:00.000Z'),
    });
    kit.orders.saved.splice(0, 1, { ...placed, total: Money.zero() });

    await expect(
      kit.useCase.execute(ORDER_ID, 'confirmed', {
        type: 'vendor',
        id: 'owner-1',
        vendorId: placed.vendorId,
      }),
    ).rejects.toMatchObject({ code: ErrorCode.ORDER_TRANSITION_NOT_ALLOWED });
    const order = await kit.useCase.execute(ORDER_ID, 'confirmed', {
      type: 'system',
      id: null,
    });

    expect(order.status).toBe('confirmed');
  });

  it('rejection saves the note as cancelReason and returns capacity', async () => {
    const kit = build();
    await kit.place();

    const order = await kit.useCase.execute(
      ORDER_ID,
      'cancelled',
      { type: 'vendor', id: 'vendor-user', vendorId: 'vendor-1' },
      'المتجر لا يستطيع تنفيذ الطلب',
    );

    expect(order).toMatchObject({
      status: 'cancelled',
      cancelReason: 'المتجر لا يستطيع تنفيذ الطلب',
    });
    expect(order.history).toHaveLength(2);
    expect(order.history[1]).toMatchObject({
      from: 'new',
      to: 'cancelled',
      actorType: 'vendor',
      note: 'المتجر لا يستطيع تنفيذ الطلب',
      at: AT,
    });
    expect(kit.released).toEqual([
      { vendorId: 'vendor-1', date: '2026-11-28', carcasses: 0 },
    ]);
    expect(kit.bookings()).toBe(0);
    expect(kit.auditRows).toMatchObject([
      {
        actorId: 'vendor-user',
        action: 'orders.status.transitioned',
        entityId: ORDER_ID,
      },
    ]);
  });

  it('refuses a transition the actor cannot make without releasing capacity or writing history', async () => {
    const kit = build();
    await kit.place('out_for_delivery');

    await expect(
      kit.useCase.execute(ORDER_ID, 'returned', {
        type: 'vendor',
        id: 'vendor-user',
        vendorId: 'vendor-1',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.ORDER_TRANSITION_NOT_ALLOWED });

    expect((await kit.orders.findById(ORDER_ID))?.history).toHaveLength(1);
    expect(kit.released).toEqual([]);
    expect(kit.published).toEqual([]);
    expect(kit.auditRows).toEqual([]);
  });

  it('scopes the locked order to the vendor and returns NOT_FOUND for another store', async () => {
    const kit = build();
    await kit.place();

    await expect(
      kit.useCase.execute(ORDER_ID, 'confirmed', {
        type: 'vendor',
        id: 'another-vendor-user',
        vendorId: 'vendor-2',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect((await kit.orders.findById(ORDER_ID))?.history).toHaveLength(1);
  });

  it('requires a cancellation note even for non-HTTP callers', async () => {
    const kit = build();
    await kit.place();

    await expect(
      kit.useCase.execute(ORDER_ID, 'cancelled', {
        type: 'admin',
        id: 'admin-1',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      details: [{ field: 'note', constraints: ['isNotEmpty'] }],
    });
    expect(kit.released).toEqual([]);
    expect(kit.auditRows).toEqual([]);
  });

  it('reverts capacity, status, history and event when capacity release fails', async () => {
    const failure = new AppError(ErrorCode.INTERNAL_ERROR);
    const kit = build({ releaseFailure: failure });
    await kit.place();

    await expect(
      kit.useCase.execute(
        ORDER_ID,
        'cancelled',
        { type: 'admin', id: 'admin-1' },
        'رفض الطلب',
      ),
    ).rejects.toBe(failure);

    expect(kit.bookings()).toBe(1);
    expect(await kit.orders.findById(ORDER_ID)).toMatchObject({
      status: 'new',
      cancelReason: null,
      history: [{ from: null, to: 'new' }],
    });
    expect(kit.published).toEqual([]);
    expect(kit.auditRows).toEqual([]);
  });

  it('reverts status, history and capacity if persistence fails after a capacity release', async () => {
    const failure = new AppError(ErrorCode.INTERNAL_ERROR);
    const kit = build({ transitionFailure: failure });
    await kit.place();

    await expect(
      kit.useCase.execute(
        ORDER_ID,
        'cancelled',
        { type: 'admin', id: 'admin-1' },
        'رفض الطلب',
      ),
    ).rejects.toBe(failure);

    expect(kit.bookings()).toBe(1);
    expect(await kit.orders.findById(ORDER_ID)).toMatchObject({
      status: 'new',
      cancelReason: null,
      history: [{ from: null, to: 'new' }],
    });
    expect(kit.published).toEqual([]);
    expect(kit.auditRows).toEqual([]);
  });

  it('applies database effects inside the status transaction before publishing', async () => {
    const kit = build();
    await kit.place();
    const updated = await kit.useCase.execute(ORDER_ID, 'confirmed', {
      type: 'admin',
      id: 'admin-1',
    });
    expect(kit.effectRows).toEqual([updated]);
    expect(kit.effectContexts).toEqual([true]);
    expect(kit.published).toHaveLength(1);
  });

  it('rolls back status, history, audit and effect rows when an atomic effect fails', async () => {
    const failure = new AppError(ErrorCode.INTERNAL_ERROR);
    const kit = build({ effectFailure: failure });
    const before = await kit.place();
    await expect(
      kit.useCase.execute(ORDER_ID, 'confirmed', {
        type: 'admin',
        id: 'admin-1',
      }),
    ).rejects.toBe(failure);
    expect(await kit.orders.findById(ORDER_ID)).toEqual(before);
    expect(kit.effectRows).toEqual([]);
    expect(kit.effectContexts).toEqual([true]);
    expect(kit.auditRows).toEqual([]);
    expect(kit.published).toEqual([]);
  });

  it('never calls an effect for forbidden transitions, invalid notes or cross-vendor access', async () => {
    const kit = build();
    await kit.place();
    await expect(
      kit.useCase.execute(ORDER_ID, 'ready', { type: 'admin', id: 'admin-1' }),
    ).rejects.toMatchObject({ code: ErrorCode.ORDER_TRANSITION_NOT_ALLOWED });
    await expect(
      kit.useCase.execute(ORDER_ID, 'cancelled', {
        type: 'admin',
        id: 'admin-1',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.VALIDATION_FAILED });
    await expect(
      kit.useCase.execute(ORDER_ID, 'confirmed', {
        type: 'vendor',
        id: 'vendor-user',
        vendorId: 'other-vendor',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(kit.effectRows).toEqual([]);
    expect(kit.effectContexts).toEqual([]);
  });
  it('enforces and saves carcass slaughter time through generic transitions atomically', async () => {
    const kit = build();
    await kit.place();
    await kit.useCase.execute(ORDER_ID, 'confirmed', {
      type: 'vendor',
      id: 'vendor-user',
      vendorId: 'vendor-1',
    });
    const before = kit.orders.saved[0];
    kit.orders.saved[0] = { ...before, carcasses: 1, orderType: 'carcass' };
    const historyBefore = kit.orders.saved[0].history;
    const auditBefore = [...kit.auditRows];
    await expect(
      kit.useCase.execute(ORDER_ID, 'preparing', {
        type: 'vendor',
        id: 'vendor-user',
        vendorId: 'vendor-1',
      }),
    ).rejects.toMatchObject({ code: ErrorCode.SLAUGHTER_TIME_REQUIRED });
    expect(kit.orders.saved[0].history).toEqual(historyBefore);
    expect(kit.auditRows).toEqual(auditBefore);
    const at = new Date('2026-11-28T11:30:00Z');
    const updated = await kit.useCase.execute(
      ORDER_ID,
      'preparing',
      { type: 'vendor', id: 'vendor-user', vendorId: 'vendor-1' },
      null,
      at,
    );
    expect(updated.slaughteredAt).toEqual(at);
    expect(updated.status).toBe('preparing');
    expect(updated.history).toHaveLength(historyBefore.length + 1);
  });
  it('gives an Adha order’s carcasses back to its slot when cancelled before preparing, and keeps them after (#131)', async () => {
    const kit = build();
    await kit.place();
    const adha = {
      ...kit.orders.saved[0],
      orderType: 'adha' as const,
      adhaSlotId: 'slot-1',
      carcasses: 2,
    };
    kit.orders.saved[0] = adha;

    await kit.useCase.execute(
      ORDER_ID,
      'cancelled',
      { type: 'vendor', id: 'vendor-user', vendorId: 'vendor-1' },
      'المتجر لا يستطيع تنفيذ الطلب',
    );
    expect(kit.released).toEqual([
      {
        vendorId: 'vendor-1',
        date: '2026-11-28',
        carcasses: 2,
        adhaSlotId: 'slot-1',
      },
    ]);

    kit.released.length = 0;
    kit.orders.saved[0] = { ...adha, status: 'preparing' };
    await kit.useCase.execute(
      ORDER_ID,
      'cancelled',
      { type: 'admin', id: 'admin-1' },
      'الذبيحة مذبوحة',
      undefined,
      true,
    );
    expect(kit.released).toEqual([]);
  });
  it('rolls back the slaughter time with status/history when a downstream transactional effect fails', async () => {
    const failure = new AppError(ErrorCode.INTERNAL_ERROR);
    const kit = build({ effectFailure: failure });
    await kit.place();
    kit.orders.saved[0] = {
      ...kit.orders.saved[0],
      status: 'confirmed',
      carcasses: 1,
    };
    const before = kit.orders.saved[0];
    await expect(
      kit.useCase.execute(
        ORDER_ID,
        'preparing',
        { type: 'vendor', id: 'vendor-user', vendorId: 'vendor-1' },
        null,
        new Date('2026-11-28T11:30:00Z'),
      ),
    ).rejects.toBe(failure);
    expect(kit.orders.saved[0]).toEqual(before);
    expect(kit.orders.saved[0].slaughteredAt).toBeNull();
  });

  describe('the wallet part', () => {
    const vendor = {
      type: 'vendor',
      id: 'vendor-user',
      vendorId: 'vendor-1',
    } as const;

    it('comes back when a store rejects the order, once, recorded on it', async () => {
      const kit = build();
      await kit.place();
      kit.holdWallet(1_500);

      const order = await kit.useCase.execute(
        ORDER_ID,
        'cancelled',
        vendor,
        'نفد المنتج',
      );

      expect(order.walletRestored.halalas).toBe(1_500);
      expect(kit.wallet.balanceOf('user-1').halalas).toBe(1_500);
      await expect(
        kit.useCase.execute(ORDER_ID, 'cancelled', vendor, 'نفد المنتج'),
      ).rejects.toMatchObject({ code: ErrorCode.ORDER_TRANSITION_NOT_ALLOWED });
      expect(kit.wallet.balanceOf('user-1').halalas).toBe(1_500);
    });

    it('stays held when cancelling with a refund, which refunds it instead', async () => {
      const kit = build();
      await kit.place();
      kit.holdWallet(1_500);

      const order = await kit.useCase.execute(
        ORDER_ID,
        'cancelled',
        { type: 'admin', id: 'admin-1' },
        'طلب العميل',
        undefined,
        true,
      );

      expect(order.walletRestored.halalas).toBe(0);
      expect(kit.wallet.balanceOf('user-1').halalas).toBe(0);
    });

    it('comes back when a failed delivery is returned', async () => {
      const kit = build();
      await kit.place('out_for_delivery');
      kit.holdWallet(1_500);
      const [placed] = kit.orders.saved;
      if (placed !== undefined)
        kit.orders.saved[0] = { ...placed, fulfilment: 'delivery' };
      const admin = { type: 'admin', id: 'admin-1' } as const;
      await kit.useCase.execute(ORDER_ID, 'delivery_failed', admin);

      const order = await kit.useCase.execute(ORDER_ID, 'returned', admin);

      expect(order.walletRestored.halalas).toBe(1_500);
      expect(kit.wallet.balanceOf('user-1').halalas).toBe(1_500);
    });

    it('stays held on any other move', async () => {
      const kit = build();
      await kit.place();
      kit.holdWallet(1_500);

      await kit.useCase.execute(ORDER_ID, 'confirmed', vendor);

      expect(kit.wallet.balanceOf('user-1').halalas).toBe(0);
    });

    it('is not given back when the move fails', async () => {
      const kit = build({ transitionFailure: new Error('boom') });
      await kit.place();
      kit.holdWallet(1_500);

      await expect(
        kit.useCase.execute(ORDER_ID, 'cancelled', vendor, 'نفد المنتج'),
      ).rejects.toThrow('boom');

      expect(kit.orders.saved[0]?.walletRestored.halalas).toBe(0);
    });
  });
});

describe('TransitionOrderUseCase, occasion orders (contract §6.3, §6.4)', () => {
  /** A confirmed occasion order of 97,000 (the test order's one line) and what its card paid. */
  async function occasion(cardPaid: number, codPart = 0, wallet = 0) {
    const orders = new InMemoryOrderRepository();
    const placed = await placeTestOrder(orders, {
      number: 'JZ-261223-0001',
      status: 'confirmed',
      paymentMethod: 'card',
      at: new Date('2026-12-23T08:00:00.000Z'),
    });
    orders.saved[0] = {
      ...placed,
      orderType: 'occasion',
      codPart: Money.of(codPart),
      wallet: Money.of(wallet),
    };
    const released: CapacityRequest[] = [];
    const transaction = { run: <T>(work: () => Promise<T>) => work() };
    const useCase = new TransitionOrderUseCase(
      orders,
      {
        release: (request) => {
          released.push(request);
          return Promise.resolve();
        },
      },
      new FixedClock(AT),
      transaction,
      { publish: () => undefined },
      { write: () => Promise.resolve() },
      new RestoreOrderWalletPartUseCase(
        orders,
        new InMemoryOrderWallet(),
        transaction,
      ),
      undefined,
      undefined,
      { execute: () => Promise.resolve(Money.of(cardPaid)) },
    );
    return { orders, released, useCase, id: placed.id };
  }
  const ADMIN = { type: 'admin', id: 'admin-1' } as const;

  it('refuses preparing while only the deposit is paid, with OCCASION_BALANCE_UNPAID', async () => {
    const kit = await occasion(29_100);

    await expect(
      kit.useCase.execute(kit.id, 'preparing', ADMIN),
    ).rejects.toMatchObject(
      new AppError(ErrorCode.OCCASION_BALANCE_UNPAID, {
        details: { orderId: kit.id },
      }),
    );
    expect(kit.orders.saved[0].status).toBe('confirmed');
  });

  it.each([
    ['both payments captured', 97_000, 0, 0],
    ['the deposit and the balance in cash', 29_100, 67_900, 0],
    ['the wallet part and the card', 90_000, 0, 7_000],
  ])('lets a covered order prepare: %s', async (_label, card, cod, wallet) => {
    const kit = await occasion(card, cod, wallet);

    const order = await kit.useCase.execute(kit.id, 'preparing', ADMIN);

    expect(order.status).toBe('preparing');
  });

  it('releases no vendor capacity when cancelled before preparing (an ordinary order does)', async () => {
    const kit = await occasion(29_100);
    const cancel = () =>
      kit.useCase.execute(
        kit.id,
        'cancelled',
        ADMIN,
        'العميل ألغى',
        undefined,
        true,
      );

    await cancel();

    expect(kit.orders.saved[0].status).toBe('cancelled');
    expect(kit.released).toEqual([]);
    kit.orders.saved[0] = {
      ...kit.orders.saved[0],
      status: 'confirmed',
      orderType: 'ready_meat',
    };
    await cancel();
    expect(kit.released).toHaveLength(1);
  });

  it('never asks an ordinary order to be covered', async () => {
    const kit = await occasion(0);
    kit.orders.saved[0] = { ...kit.orders.saved[0], orderType: 'ready_meat' };

    const order = await kit.useCase.execute(kit.id, 'preparing', ADMIN);

    expect(order.status).toBe('preparing');
  });
});
