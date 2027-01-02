import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Clock } from '@common/time/clock.port';
import type { AuditLogWriter } from '@infra/audit/audit-log-writer';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import type { OutboxWriter } from '@infra/database/outbox-writer';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { EventPublisher } from '@infra/event-bus/event-publisher';
import type { PaymentProviderService } from '@integrations/payments';
import type {
  CharityPaymentStatus,
  PaymentAttempt,
  PaymentRecoveryRepository,
  PaymentRepository,
} from '@modules/payments';
import { LATE_REFUNDS } from '../late-refunds.constants';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';
import type { ExpireOrderUseCase } from './expire-order.use-case';
import type { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import { RetryLateRefundsUseCase } from './retry-late-refunds.use-case';
import type { TransitionOrderUseCase } from './transition-order.use-case';

const NOW = new Date('2026-12-29T12:00:00.000Z');

function makeAttempt(overrides: Partial<PaymentAttempt> = {}): PaymentAttempt {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    orderId: '22222222-2222-4222-8222-222222222222',
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(15_000),
    status: 'captured',
    providerRef: 'fake:11111111-1111-4111-8111-111111111111',
    redirectUrl: null,
    createdAt: new Date('2026-12-29T11:50:00.000Z'),
    ...overrides,
  };
}

function makeFixture(now = NOW) {
  let currentTime = now;
  const clock: Clock = { now: () => currentTime };
  const payments: Pick<PaymentRecoveryRepository, 'listPendingLateRefunds'> = {
    listPendingLateRefunds: jest.fn().mockResolvedValue([]),
  };
  const orderStatus: Pick<ApplyPaymentStatusUseCase, 'completeLateRefund'> = {
    completeLateRefund: jest.fn().mockResolvedValue(undefined),
  };
  const charityStatus: Pick<CharityPaymentStatus, 'completeLateRefund'> = {
    completeLateRefund: jest.fn().mockResolvedValue(undefined),
  };
  const useCase = new RetryLateRefundsUseCase(
    payments,
    orderStatus,
    clock,
    charityStatus,
  );
  return {
    useCase,
    payments,
    orderStatus,
    charityStatus,
    advanceMs: (ms: number) => {
      currentTime = new Date(currentTime.getTime() + ms);
    },
  };
}

describe('RetryLateRefundsUseCase', () => {
  it('recovers a pending order late refund (including rows already stuck before this change)', async () => {
    const { useCase, payments, orderStatus } = makeFixture();
    const stuck = makeAttempt();
    (payments.listPendingLateRefunds as jest.Mock).mockResolvedValue([stuck]);

    const processed = await useCase.execute(LATE_REFUNDS.batchSize);

    expect(processed).toBe(1);
    expect(payments.listPendingLateRefunds).toHaveBeenCalledWith(
      new Date(NOW.getTime() - LATE_REFUNDS.minAgeMs),
      LATE_REFUNDS.batchSize,
      [],
    );
    expect(orderStatus.completeLateRefund).toHaveBeenCalledTimes(1);
    expect(orderStatus.completeLateRefund).toHaveBeenCalledWith(
      stuck,
      stuck.providerRef,
    );
  });

  it('recovers a pending charity late refund and ignores visit and animal payments', async () => {
    const { useCase, payments, orderStatus, charityStatus } = makeFixture();
    const charity = makeAttempt({
      id: '33333333-3333-4333-8333-333333333333',
      orderId: null,
      charityContributionId: '44444444-4444-4444-8444-444444444444',
      providerRef: 'fake:charity',
    });
    const visit = makeAttempt({
      id: '55555555-5555-4555-8555-555555555555',
      orderId: null,
      charityContributionId: null,
      visitBookingId: '66666666-6666-4666-8666-666666666666',
      providerRef: 'fake:visit',
    });
    const animal = makeAttempt({
      id: '77777777-7777-4777-8777-777777777777',
      orderId: null,
      charityContributionId: null,
      reservedAnimalId: '88888888-8888-4888-8888-888888888888',
      providerRef: 'fake:animal',
    });
    (payments.listPendingLateRefunds as jest.Mock).mockResolvedValue([
      charity,
      visit,
      animal,
    ]);

    await useCase.execute(LATE_REFUNDS.batchSize);

    expect(charityStatus.completeLateRefund).toHaveBeenCalledTimes(1);
    expect(charityStatus.completeLateRefund).toHaveBeenCalledWith(
      charity,
      'fake:charity',
    );
    expect(orderStatus.completeLateRefund).not.toHaveBeenCalled();
  });

  it('continues with remaining rows when the provider refuses or times out, and backs off the bad row', async () => {
    const { useCase, payments, orderStatus, advanceMs } = makeFixture();
    const bad = makeAttempt({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      providerRef: 'fake:bad',
    });
    const good = makeAttempt({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      providerRef: 'fake:good',
    });
    (payments.listPendingLateRefunds as jest.Mock).mockResolvedValue([
      bad,
      good,
    ]);
    (orderStatus.completeLateRefund as jest.Mock)
      .mockRejectedValueOnce(new AppError(ErrorCode.SERVICE_UNAVAILABLE))
      .mockResolvedValueOnce(undefined);

    await useCase.execute(LATE_REFUNDS.batchSize);

    expect(orderStatus.completeLateRefund).toHaveBeenCalledTimes(2);
    expect(orderStatus.completeLateRefund).toHaveBeenNthCalledWith(
      2,
      good,
      'fake:good',
    );

    // Next minute: bad row is excluded so newer rows are not starved.
    advanceMs(60_000);
    (payments.listPendingLateRefunds as jest.Mock).mockResolvedValue([]);
    await useCase.execute(LATE_REFUNDS.batchSize);
    expect(payments.listPendingLateRefunds).toHaveBeenLastCalledWith(
      expect.any(Date),
      LATE_REFUNDS.batchSize,
      [bad.id],
    );

    // After backoff expires: bad row is eligible again.
    advanceMs(LATE_REFUNDS.failureBackoffMs);
    await useCase.execute(LATE_REFUNDS.batchSize);
    expect(payments.listPendingLateRefunds).toHaveBeenLastCalledWith(
      expect.any(Date),
      LATE_REFUNDS.batchSize,
      [],
    );
  });

  it('when first provider call fails, next run refunds with one notification and one ledger move; job + webhook complete once', async () => {
    let status: PaymentAttempt['status'] = 'captured';
    let refundPending = true;
    const attempt = makeAttempt();
    const order = {
      id: attempt.orderId!,
      userId: 'user-1',
      status: 'cancelled',
      orderType: 'standard',
      total: attempt.amount,
      walletHalalas: 0,
    };
    const move = jest
      .fn()
      .mockImplementation(
        (_p: PaymentAttempt, next: PaymentAttempt['status']) => {
          status = next;
          return Promise.resolve();
        },
      );
    const completeRefund = jest.fn().mockImplementation(() => {
      refundPending = false;
      return Promise.resolve();
    });
    const outboxWrite = jest.fn().mockResolvedValue(undefined);
    const publish = jest.fn();
    const providerRefund = jest
      .fn()
      .mockRejectedValueOnce(new AppError(ErrorCode.SERVICE_UNAVAILABLE))
      .mockResolvedValue({ providerRef: 'geidea-order-1', status: 'refunded' });

    const payments = {
      listPendingLateRefunds: jest
        .fn()
        .mockImplementation(() =>
          Promise.resolve(refundPending ? [attempt] : []),
        ),
      hasPendingRefund: jest
        .fn()
        .mockImplementation(() => Promise.resolve(refundPending)),
      lockForWrite: jest
        .fn()
        .mockImplementation(() => Promise.resolve({ ...attempt, status })),
      completeRefund,
      move,
    } as unknown as PaymentRepository & PaymentRecoveryRepository;

    // Serialize transactions in the mock just as PostgreSQL FOR UPDATE row locks do.
    let txChain = Promise.resolve();
    const runSerialized = <T>(fn: () => Promise<T>): Promise<T> => {
      const next = txChain.then(fn, fn);
      txChain = next.then(
        () => undefined,
        () => undefined,
      );
      return next;
    };

    const applyOrder = new ApplyPaymentStatusUseCase(
      { lockForWrite: jest.fn().mockResolvedValue(order) },
      payments,
      { now: () => NOW },
      {
        run: runSerialized,
      } as unknown as TransactionRunner,
      {
        runOnce: <T>(_s: string, _k: string, fn: () => Promise<T>) => fn(),
      } as unknown as IdempotencyRunner,
      {} as unknown as TransitionOrderUseCase,
      {} as unknown as ExpireOrderUseCase,
      { write: jest.fn() } as unknown as AuditLogWriter,
      {
        forProvider: () => ({ refund: providerRefund }),
      } as unknown as PaymentProviderService,
      { write: outboxWrite } as unknown as OutboxWriter,
      { publish } as unknown as EventPublisher,
      {} as unknown as RestoreOrderWalletPartUseCase,
    );

    let currentTime = NOW;
    const retry = new RetryLateRefundsUseCase(payments, applyOrder, {
      now: () => currentTime,
    });

    // First run: provider fails -> stays pending, no notification, no move.
    await retry.execute(LATE_REFUNDS.batchSize);
    expect(refundPending).toBe(true);
    expect(move).not.toHaveBeenCalled();
    expect(outboxWrite).not.toHaveBeenCalled();

    // Advance past backoff: job and webhook race -> completes exactly once.
    currentTime = new Date(
      currentTime.getTime() + LATE_REFUNDS.failureBackoffMs + 1_000,
    );
    await Promise.all([
      retry.execute(LATE_REFUNDS.batchSize),
      applyOrder.completeLateRefund(attempt, attempt.providerRef!),
    ]);

    expect(refundPending).toBe(false);
    expect(completeRefund).toHaveBeenCalledTimes(1);
    expect(move).toHaveBeenCalledTimes(1);
    expect(move).toHaveBeenCalledWith(
      expect.objectContaining({ id: attempt.id }),
      'refunded',
    );
    expect(outboxWrite).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledTimes(1);
  });
});
