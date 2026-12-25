import { SyncRefundPendingUseCase } from '@modules/orders';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import {
  PaymentProviderService,
  type PaymentProvider,
} from '@integrations/payments';
import type {
  Order,
  OrderAdhaTerms,
  OrderTransitionActor,
} from '@modules/orders';
import type { PaymentAttempt } from '@modules/payments';
import type { WalletMovement } from '@modules/wallet';
import { InMemoryRefundRepository } from '../domain/fakes/in-memory-refund.repository.fake';
import { CancelOrderUseCase } from './cancel-order.use-case';
import { RefundReturnedOrderUseCase } from './refund-returned-order.use-case';
import { RefundOrderByChoiceUseCase } from './refund-order-by-choice.use-case';
import { ListOrderRefundsUseCase } from './list-order-refunds.use-case';
import { QuoteOrderCancellationUseCase } from './quote-order-cancellation.use-case';
import { ReadRefundableUseCase } from './read-refundable.use-case';
import { RefundOrderUseCase } from './refund-order.use-case';
import { SendCardRefundToWalletUseCase } from './send-card-refund-to-wallet.use-case';
import { SendCardRefundsUseCase } from './send-card-refunds.use-case';

/** A confirmed delivery order of 1000 SAR (unit tests: a partial double of `Order`). */
export function testOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'order-1',
    userId: 'user-1',
    status: 'confirmed',
    fulfilment: 'delivery',
    paymentMethod: 'card',
    subtotal: Money.of(98_500),
    discount: Money.of(1_000),
    pointsDiscount: Money.of(500),
    deliveryFee: Money.of(3_000),
    total: Money.of(100_000),
    wallet: Money.zero(),
    walletRestored: Money.zero(),
    walletGivenBack: Money.zero(),
    refundPending: Money.zero(),
    adhaSlotId: null,
    ...overrides,
  } as Order;
}

/** A captured card payment of the order (unit tests). */
export function testPayment(
  overrides: Partial<PaymentAttempt> = {},
): PaymentAttempt {
  return {
    id: 'payment-1',
    orderId: 'order-1',
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(100_000),
    status: 'captured',
    providerRef: 'payment-1',
    redirectUrl: null,
    createdAt: new Date('2026-12-20T08:00:00Z'),
    ...overrides,
  };
}

/**
 * The refunds use cases with their collaborators in memory (unit tests only). The spec
 * passes the fake payment provider (R22) and, to test repeats, an idempotency double
 * that replays; by default every run is a first run. Orders are a map; a transition
 * records itself and sets the status; wallet movements and outbox writes are recorded.
 */
export function refundsTestKit(
  provider: PaymentProvider,
  idempotency: Pick<IdempotencyRunner, 'runOnce'> = {
    runOnce: (_operation, _key, work) => work(),
  },
) {
  const orders = new Map<string, Order>();
  const payments = new Map<string, PaymentAttempt>();
  /** Payments captured late that the provider is refunding whole (`hasPendingRefund`). */
  const lateRefunding = new Set<string>();
  const refunds = new InMemoryRefundRepository();
  const audit = new InMemoryAuditLog();
  const movements: WalletMovement[] = [];
  const outbox: { key: string; payload: unknown }[] = [];
  const paymentLedger: {
    paymentId: string;
    kind: 'capture' | 'refund';
    orderRefundId: string | null;
    amountHalalas: number;
  }[] = [];
  /** As the table's unique indexes with ON CONFLICT DO NOTHING: one row per order refund, one NULL-keyed row per payment and kind. */
  const insertLedger = (entry: (typeof paymentLedger)[number]) => {
    const taken = paymentLedger.some((e) =>
      entry.orderRefundId === null
        ? e.orderRefundId === null &&
          e.paymentId === entry.paymentId &&
          e.kind === entry.kind
        : e.orderRefundId === entry.orderRefundId,
    );
    if (!taken) paymentLedger.push(entry);
  };
  const transitions: {
    orderId: string;
    actor: OrderTransitionActor;
    note: string | null;
  }[] = [];
  const transactions = { run: <T>(work: () => Promise<T>) => work() };
  const find = (id: string) => {
    const order = orders.get(id);
    if (order === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return Promise.resolve(order);
  };
  const lockOrder = { execute: find };
  const findOrder = {
    execute: async (userId: string, id: string) => {
      const order = await find(id);
      if (order.userId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
      return order;
    },
  };
  const transition = {
    execute: async (
      orderId: string,
      to: Order['status'],
      actor: OrderTransitionActor,
      note: string | null = null,
    ) => {
      orders.set(orderId, { ...(await find(orderId)), status: to });
      transitions.push({ orderId, actor, note });
      // As TransitionOrderUseCase does.
      if (to === 'cancelled' || to === 'returned') {
        await refundPending.execute(orderId);
      }
      return find(orderId);
    },
  };
  const paymentReads = {
    latest: (orderId: string) =>
      Promise.resolve(
        [...payments.values()].find((p) => p.orderId === orderId) ?? null,
      ),
    capturedOfOrder: (orderId: string) =>
      Promise.resolve(
        [...payments.values()]
          .filter((p) => p.orderId === orderId && p.status === 'captured')
          // As the repository: newest first, the larger id first on a tie.
          .sort(
            (a, b) =>
              b.createdAt.getTime() - a.createdAt.getTime() ||
              b.id.localeCompare(a.id),
          ),
      ),
    find: (id: string) => Promise.resolve(payments.get(id) ?? null),
    hasPendingRefund: (id: string) => Promise.resolve(lateRefunding.has(id)),
    recordOrderRefundLedger: (
      paymentId: string,
      orderRefundId: string,
      amount: Money,
    ) => {
      insertLedger({
        paymentId,
        kind: 'refund',
        orderRefundId,
        amountHalalas: amount.halalas,
      });
      return Promise.resolve();
    },
  };
  const wallet = {
    execute: (movement: WalletMovement) => {
      movements.push(movement);
      return Promise.resolve({ applied: true } as never);
    },
  };
  const outboxWriter = {
    write: (key: string, _topic: string, payload: unknown) => {
      outbox.push({ key, payload });
      return Promise.resolve();
    },
  };
  const providers = new PaymentProviderService(
    {
      activeProvider: 'fake',
      deploymentEnv: 'development',
      publicBaseUrl: 'http://localhost',
    },
    [provider],
  );
  const clock = new FixedClock(new Date('2026-12-20T09:00:00Z'));
  /** Each Adha slot's terms by id (the adha module's ORDER_ADHA_SLOTS). */
  const adhaTerms = new Map<string, OrderAdhaTerms>();
  const readAdhaTerms = {
    execute: (order: Pick<Order, 'adhaSlotId'>) =>
      Promise.resolve(
        order.adhaSlotId === null
          ? null
          : (adhaTerms.get(order.adhaSlotId) ?? null),
      ),
  };
  /** Cash collected on delivery, per order id (COD). */
  const collected = new Map<string, number>();
  const readRefundable = new ReadRefundableUseCase(paymentReads, refunds, {
    execute: (orderId: string) =>
      Promise.resolve(Money.of(collected.get(orderId) ?? 0)),
  });
  // The orders module's own use case, on the kit's orders and refunds.
  const refundPending = new SyncRefundPendingUseCase(
    transactions,
    lockOrder,
    {
      setRefundPending: (id: string, amount: Money) => {
        orders.set(id, { ...orders.get(id)!, refundPending: amount });
        return Promise.resolve();
      },
    },
    { refundableOf: (order: Order) => readRefundable.execute(order) },
  );
  const refundOrder = new RefundOrderUseCase(
    transactions,
    idempotency,
    lockOrder,
    readRefundable,
    refunds,
    wallet,
    audit,
    outboxWriter,
    refundPending,
  );
  const refundByChoice = new RefundOrderByChoiceUseCase(
    transactions,
    lockOrder,
    readRefundable,
    refundOrder,
  );
  return {
    orders,
    payments,
    lateRefunding,
    collected,
    refunds,
    audit,
    movements,
    outbox,
    paymentLedger,
    transitions,
    clock,
    adhaTerms,
    readRefundable,
    refundOrder,
    refundByChoice,
    toWallet: new SendCardRefundToWalletUseCase(
      transactions,
      idempotency,
      lockOrder,
      refunds,
      wallet,
      audit,
      outboxWriter,
      clock,
      refundPending,
      readRefundable,
    ),
    cancel: new CancelOrderUseCase(
      transactions,
      idempotency,
      lockOrder,
      transition,
      refundByChoice,
      new ListOrderRefundsUseCase(refunds, clock),
      readAdhaTerms,
      clock,
    ),
    refundReturned: new RefundReturnedOrderUseCase(
      transactions,
      idempotency,
      lockOrder,
      refundByChoice,
      new ListOrderRefundsUseCase(refunds, clock),
      readRefundable,
    ),
    quote: new QuoteOrderCancellationUseCase(
      findOrder,
      readRefundable,
      readAdhaTerms,
      clock,
    ),
    send: new SendCardRefundsUseCase(
      refunds,
      paymentReads,
      providers,
      transactions,
      outboxWriter,
      idempotency,
      audit,
      refundPending,
      lockOrder,
    ),
  };
}
