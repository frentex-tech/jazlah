import { FixedClock } from '@common/time/fixed-clock.fake';
import type { EventPublisher } from '@infra/event-bus/event-publisher';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { Order } from '../domain/order.type';
import { LockOrderUseCase } from './lock-order.use-case';
import { ScopeOrderOperationUseCase } from './scope-order-operation.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';

/** Real orders/scope/state machine over deterministic in-memory repositories. */
export async function vendorOperationTestKit(
  options: {
    status?: Order['status'];
    fulfilment?: Order['fulfilment'];
    paymentMethod?: Order['paymentMethod'];
    vendorId?: string;
    carcasses?: number;
    slaughteredAt?: Date | null;
    platformVendorId?: string | null;
  } = {},
) {
  const orders = new InMemoryOrderRepository();
  const audit = new InMemoryAuditLog();
  const published: unknown[] = [];
  const locks: {
    id: string;
    vendorId: string | undefined;
    inTransaction: boolean;
  }[] = [];
  let open = false;
  const transactions = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      if (open) return work();
      const before = [...orders.saved];
      const auditBefore = [...audit.rows];
      const eventCount = published.length;
      open = true;
      try {
        return await work();
      } catch (error) {
        orders.saved.splice(0, orders.saved.length, ...before);
        audit.rows = auditBefore;
        published.splice(eventCount);
        throw error;
      } finally {
        open = false;
      }
    },
  };
  const placed = await placeTestOrder(orders, {
    number: 'JZ-261203-0001',
    vendorId: options.vendorId ?? 'vendor-1',
    status: options.status ?? 'new',
    paymentMethod: options.paymentMethod ?? 'cod',
    at: new Date('2026-12-03T09:00:00Z'),
  });
  const order: Order = {
    ...placed,
    fulfilment: options.fulfilment ?? placed.fulfilment,
    carcasses: options.carcasses ?? placed.carcasses,
    slaughteredAt: options.slaughteredAt ?? null,
  };
  orders.saved[0] = order;
  const lock = new LockOrderUseCase({
    lockForWrite: (id, vendorId) => {
      locks.push({ id, vendorId, inTransaction: open });
      return orders.lockForWrite(id, vendorId);
    },
  });
  const directory = {
    platformVendorId: () =>
      Promise.resolve(
        options.platformVendorId === undefined
          ? 'platform-1'
          : options.platformVendorId,
      ),
  };
  const scope = new ScopeOrderOperationUseCase(lock, directory);
  const publisher: Pick<EventPublisher, 'publish'> = {
    publish: (eventClass, event) => {
      published.push({ eventClass, event });
    },
  };
  const transition = new TransitionOrderUseCase(
    orders,
    { release: () => Promise.resolve() },
    new FixedClock(new Date('2026-12-03T10:00:00Z')),
    transactions,
    publisher,
    audit,
    { execute: () => Promise.resolve(null) },
  );
  return {
    orders,
    order,
    audit,
    published,
    locks,
    transactions,
    lock,
    directory,
    scope,
    transition,
    inTransaction: () => open,
  };
}
