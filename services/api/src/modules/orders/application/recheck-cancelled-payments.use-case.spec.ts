import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { Clock } from '@common/time/clock.port';
import type { PaymentProviderService } from '@integrations/payments';
import type {
  PaymentAttempt,
  PaymentRecoveryRepository,
} from '@modules/payments';
import { CANCELLED_PAYMENT_RECHECK } from '../cancelled-payment-recheck.constants';
import type { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';
import { RecheckCancelledPaymentsUseCase } from './recheck-cancelled-payments.use-case';

const NOW = new Date('2026-12-29T12:00:00.000Z');

function makeCancelledAttempt(
  overrides: Partial<PaymentAttempt> = {},
): PaymentAttempt {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    orderId: '22222222-2222-4222-8222-222222222222',
    charityContributionId: null,
    provider: 'fake',
    method: 'card',
    amount: Money.of(20_000),
    status: 'cancelled',
    providerRef: 'fake:11111111-1111-4111-8111-111111111111',
    redirectUrl: null,
    createdAt: new Date('2026-12-29T11:45:00.000Z'),
    ...overrides,
  };
}

function makeFixture(now = NOW) {
  let currentTime = now;
  const clock: Clock = { now: () => currentTime };
  const payments: Pick<
    PaymentRecoveryRepository,
    'listRecentlyCancelledOrderPayments'
  > = {
    listRecentlyCancelledOrderPayments: jest.fn().mockResolvedValue([]),
  };
  const getStatus = jest.fn().mockResolvedValue(null);
  const providers: Pick<PaymentProviderService, 'forProvider'> = {
    forProvider: jest.fn().mockReturnValue({ getStatus }),
  };
  const applyStatus: Pick<ApplyPaymentStatusUseCase, 'execute'> = {
    execute: jest.fn().mockResolvedValue(undefined),
  };
  const useCase = new RecheckCancelledPaymentsUseCase(
    payments,
    providers,
    applyStatus,
    clock,
  );
  return {
    useCase,
    payments,
    getStatus,
    applyStatus,
    advanceMs: (ms: number) => {
      currentTime = new Date(currentTime.getTime() + ms);
    },
  };
}

describe('RecheckCancelledPaymentsUseCase', () => {
  it('passes a captured old attempt through ApplyPaymentStatusUseCase', async () => {
    const { useCase, payments, getStatus, applyStatus } = makeFixture();
    const attempt = makeCancelledAttempt();
    const captured = {
      providerRef: attempt.providerRef!,
      status: 'captured' as const,
      amount: attempt.amount,
      redirectUrl: null,
    };
    (
      payments.listRecentlyCancelledOrderPayments as jest.Mock
    ).mockResolvedValue([attempt]);
    getStatus.mockResolvedValue(captured);

    const checked = await useCase.execute(CANCELLED_PAYMENT_RECHECK.batchSize);

    expect(checked).toBe(1);
    expect(payments.listRecentlyCancelledOrderPayments).toHaveBeenCalledWith(
      new Date(NOW.getTime() - CANCELLED_PAYMENT_RECHECK.recentWindowMs),
      CANCELLED_PAYMENT_RECHECK.batchSize,
      [],
    );
    expect(applyStatus.execute).toHaveBeenCalledTimes(1);
    expect(applyStatus.execute).toHaveBeenCalledWith(attempt, captured);
  });

  it('leaves unpaid, unknown, or errored attempts unchanged and respects cooldown and limit', async () => {
    const { useCase, payments, getStatus, applyStatus, advanceMs } =
      makeFixture();
    const unpaid = makeCancelledAttempt({
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      providerRef: 'fake:unpaid',
    });
    const errored = makeCancelledAttempt({
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      providerRef: 'fake:errored',
    });
    (
      payments.listRecentlyCancelledOrderPayments as jest.Mock
    ).mockResolvedValue([unpaid, errored]);
    getStatus
      .mockResolvedValueOnce({
        providerRef: 'fake:unpaid',
        status: 'initiated',
        amount: unpaid.amount,
        redirectUrl: null,
      })
      .mockRejectedValueOnce(new AppError(ErrorCode.SERVICE_UNAVAILABLE));

    await useCase.execute(5);

    expect(applyStatus.execute).not.toHaveBeenCalled();
    expect(payments.listRecentlyCancelledOrderPayments).toHaveBeenCalledWith(
      expect.any(Date),
      5,
      [],
    );

    // Next tick within cooldown: both attempts are excluded so the provider is not flooded.
    advanceMs(CANCELLED_PAYMENT_RECHECK.everyMs);
    (
      payments.listRecentlyCancelledOrderPayments as jest.Mock
    ).mockResolvedValue([]);
    await useCase.execute(5);
    expect(
      payments.listRecentlyCancelledOrderPayments,
    ).toHaveBeenLastCalledWith(expect.any(Date), 5, [unpaid.id, errored.id]);

    // After cooldown expires: eligible again.
    advanceMs(CANCELLED_PAYMENT_RECHECK.recheckCooldownMs);
    await useCase.execute(5);
    expect(
      payments.listRecentlyCancelledOrderPayments,
    ).toHaveBeenLastCalledWith(expect.any(Date), 5, []);
  });
});
