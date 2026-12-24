import { Money } from '@common/money/money';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import type { OutboxWriter } from '@infra/database/outbox-writer';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { EventPublisher } from '@infra/event-bus/event-publisher';
import {
  PaymentProviderService,
  type PaymentProvider,
} from '@integrations/payments';
import type {
  PaymentAttempt,
  PaymentOccasionPart,
  PaymentRepository,
} from '@modules/payments';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { OrderStatus } from '../domain/order-status.type';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';
import type { ExpireOrderUseCase } from './expire-order.use-case';
import type { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import type { TransitionOrderUseCase } from './transition-order.use-case';

const NOW = new Date('2026-12-23T10:00:00Z');

/** Captured payments refunded by the provider at once. */
const provider: PaymentProvider = {
  name: 'fake',
  createIntent: () => Promise.reject(new Error('createIntent')),
  getStatus: () => Promise.reject(new Error('getStatus')),
  refund: () =>
    Promise.resolve({ status: 'refunded', providerRef: 'refund-1' }),
  verifyWebhook: () => false,
  parseWebhook: () => {
    throw new Error('parseWebhook');
  },
};

async function setUp(
  orderStatus: OrderStatus,
  occasionPart?: PaymentOccasionPart,
  covered: Readonly<{ cardPaid?: number; codPart?: number }> = {},
  paymentStatus: PaymentAttempt['status'] = 'initiated',
  ordinary?: Readonly<{ amount: number; wallet: number }>,
) {
  const orders = new InMemoryOrderRepository();
  const order = await placeTestOrder(orders, {
    number: 'JZ-261223-0001',
    status: orderStatus,
    paymentMethod: 'card',
    at: new Date('2026-12-23T09:00:00Z'),
  });
  orders.saved[0] =
    ordinary === undefined
      ? {
          ...order,
          orderType: 'occasion',
          expiresAt: null,
          codPart: Money.of(covered.codPart ?? 0),
        }
      : { ...order, wallet: Money.of(ordinary.wallet) };
  const locks: string[] = [];
  const payment: PaymentAttempt = {
    id: 'payment-1',
    orderId: order.id,
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(ordinary?.amount ?? 90_750),
    status: paymentStatus,
    providerRef: 'ref-1',
    redirectUrl: null,
    createdAt: new Date('2026-12-23T09:30:00Z'),
    ...(occasionPart === undefined ? {} : { occasionPart }),
  };
  const stored = new Map([[payment.id, payment]]);
  const lateRefunds = new Map<string, 'pending' | 'refunded'>();
  const payments: Partial<PaymentRepository> = {
    lockForWrite: (id) => {
      locks.push(`payment:${id}`);
      return Promise.resolve(stored.get(id) ?? null);
    },
    recordEvent: () => Promise.resolve(),
    move: (moved, status) => {
      stored.set(moved.id, { ...moved, status });
      return Promise.resolve();
    },
    startRefund: (late) => {
      lateRefunds.set(late.id, 'pending');
      return Promise.resolve();
    },
    hasPendingRefund: (id) =>
      Promise.resolve(lateRefunds.get(id) === 'pending'),
    completeRefund: (id) => {
      lateRefunds.set(id, 'refunded');
      return Promise.resolve();
    },
  };
  const transitions: OrderStatus[] = [];
  const told: PaymentAttempt[] = [];
  const useCase = new ApplyPaymentStatusUseCase(
    orders,
    payments as PaymentRepository,
    new FixedClock(NOW),
    { run: (work) => work() } as TransactionRunner,
    {} as IdempotencyRunner,
    {
      execute: (_id: string, to: OrderStatus) => {
        transitions.push(to);
        return Promise.resolve(orders.saved[0]);
      },
    } as unknown as TransitionOrderUseCase,
    {} as ExpireOrderUseCase,
    { write: () => Promise.resolve() } as unknown as AuditLogWriter,
    new PaymentProviderService(
      {
        activeProvider: 'fake',
        deploymentEnv: 'development',
        publicBaseUrl: 'http://localhost',
      },
      [provider],
    ),
    { write: () => Promise.resolve() } as unknown as OutboxWriter,
    { publish: () => undefined } as unknown as EventPublisher,
    {} as RestoreOrderWalletPartUseCase,
    undefined,
    {
      captured: (captured) => {
        locks.push('told');
        told.push(captured);
        return Promise.resolve();
      },
    },
    { execute: () => Promise.resolve(Money.of(covered.cardPaid ?? 0)) },
    {
      lockOf: (orderId) => {
        locks.push(`request:${orderId}`);
        return Promise.resolve();
      },
    },
  );
  const capture = () =>
    useCase.execute(payment, {
      providerRef: 'ref-1',
      status: 'captured',
      amount: Money.of(ordinary?.amount ?? 90_750),
      redirectUrl: null,
    });
  return { stored, lateRefunds, transitions, told, capture, locks, order };
}

describe('ApplyPaymentStatusUseCase', () => {
  it('confirms an unpaid order on its deposit, then tells occasions', async () => {
    const kit = await setUp('pending_payment', 'deposit');

    await kit.capture();

    expect(kit.stored.get('payment-1')?.status).toBe('captured');
    expect(kit.transitions).toEqual(['confirmed']);
    expect(kit.told.map((p) => [p.id, p.status, p.occasionPart])).toEqual([
      ['payment-1', 'captured', 'deposit'],
    ]);
    expect(kit.lateRefunds.size).toBe(0);
  });

  it.each<OrderStatus>(['confirmed', 'preparing'])(
    'takes a balance on a %s order as a normal capture: no move, no late refund',
    async (status) => {
      const kit = await setUp(status, 'balance');

      await kit.capture();

      expect(kit.stored.get('payment-1')?.status).toBe('captured');
      expect(kit.transitions).toEqual([]);
      expect(kit.lateRefunds.size).toBe(0);
      expect(kit.told.map((p) => p.occasionPart)).toEqual(['balance']);
    },
  );

  it.each<[OrderStatus, PaymentOccasionPart | undefined]>([
    ['cancelled', 'balance'],
    ['cancelled', 'deposit'],
    ['confirmed', 'deposit'],
    ['cancelled', undefined],
  ])(
    'refunds whole a capture on a %s order (%s) as a late capture, telling occasions nothing',
    async (status, part) => {
      const kit = await setUp(status, part);

      await kit.capture();

      expect(kit.transitions).toEqual([]);
      expect(kit.lateRefunds.get('payment-1')).toBe('refunded');
      expect(kit.stored.get('payment-1')?.status).toBe('refunded');
      expect(kit.told).toEqual([]);
    },
  );

  it('never calls the occasions port for an ordinary payment', async () => {
    const kit = await setUp('pending_payment');

    await kit.capture();

    expect(kit.transitions).toEqual(['confirmed']);
    expect(kit.told).toEqual([]);
  });

  it('refunds whole an attempt a retry cancelled that charges another amount, leaving the order waiting', async () => {
    // The retry took 30,000 from the wallet: the card owes 67,000, the old attempt 97,000.
    const kit = await setUp('pending_payment', undefined, {}, 'cancelled', {
      amount: 97_000,
      wallet: 30_000,
    });

    await kit.capture();

    expect(kit.transitions).toEqual([]);
    expect([...kit.lateRefunds.keys()]).toEqual(['payment-1']);
    expect(kit.told).toEqual([]);
  });

  it('locks an occasion order’s request before its payment', async () => {
    const kit = await setUp('confirmed', 'balance', { cardPaid: 90_750 });

    await kit.capture();

    expect(kit.locks.slice(0, 2)).toEqual([
      `request:${kit.order.id}`,
      'payment:payment-1',
    ]);
  });

  it.each([
    ['another balance already captured', { cardPaid: 97_000 }],
    ['the balance chosen in cash', { cardPaid: 90_750, codPart: 6_250 }],
  ])(
    'refunds whole a balance captured once the order is covered (%s), telling occasions nothing',
    async (_case, covered) => {
      const kit = await setUp('confirmed', 'balance', covered);

      await kit.capture();

      expect(kit.lateRefunds.get('payment-1')).toBe('refunded');
      expect(kit.stored.get('payment-1')?.status).toBe('refunded');
      expect(kit.told).toEqual([]);
    },
  );

  it('takes a balance as normal while the order lacks one halala of it', async () => {
    const kit = await setUp('confirmed', 'balance', { cardPaid: 96_999 });

    await kit.capture();

    expect(kit.lateRefunds.size).toBe(0);
    expect(kit.told.map((p) => p.occasionPart)).toEqual(['balance']);
  });

  it.each<[OrderStatus, PaymentOccasionPart]>([
    ['pending_payment', 'deposit'],
    ['pending_payment', 'full'],
    ['confirmed', 'balance'],
  ])(
    'refunds whole a cancelled attempt captured later on a %s order (%s), telling occasions nothing (QA P-1)',
    async (status, part) => {
      const kit = await setUp(status, part, {}, 'cancelled');

      await kit.capture();

      expect(kit.transitions).toEqual([]);
      expect(kit.lateRefunds.get('payment-1')).toBe('refunded');
      expect(kit.stored.get('payment-1')?.status).toBe('refunded');
      expect(kit.told).toEqual([]);
    },
  );

  it('still confirms an ordinary order on a cancelled attempt captured later that charges what the card owes', async () => {
    // 97,000 total, nothing from the wallet: the old attempt of 97,000 pays it.
    const kit = await setUp('pending_payment', undefined, {}, 'cancelled', {
      amount: 97_000,
      wallet: 0,
    });

    await kit.capture();

    expect(kit.transitions).toEqual(['confirmed']);
    expect(kit.lateRefunds.size).toBe(0);
    expect(kit.stored.get('payment-1')?.status).toBe('captured');
  });
});
