import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import type { PaymentProviderService } from '@integrations/payments';
import type { PaymentRepository } from '@modules/payments';
import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import type { ExpireOrderUseCase } from './expire-order.use-case';
import type { ReconcileOrderPaymentUseCase } from './reconcile-order-payment.use-case';
import { RetryOrderPaymentUseCase } from './retry-order-payment.use-case';
import type { TakeOrderWalletPartUseCase } from './take-order-wallet-part.use-case';

describe('RetryOrderPaymentUseCase', () => {
  it('refuses an occasion order with OCCASION_ACTION_NOT_ALLOWED: its payments go through the occasion', async () => {
    const orders = new InMemoryOrderRepository();
    const order = await placeTestOrder(orders, {
      number: 'JZ-261223-0001',
      status: 'pending_payment',
      paymentMethod: 'card',
      at: new Date('2026-12-23T09:00:00Z'),
    });
    orders.saved[0] = { ...order, orderType: 'occasion', expiresAt: null };
    const reconcile = {
      execute: () => Promise.reject(new Error('not reached')),
    };
    const useCase = new RetryOrderPaymentUseCase(
      orders,
      {} as PaymentRepository,
      new FixedClock(new Date('2026-12-23T09:05:00Z')),
      {} as PaymentProviderService,
      {} as TransactionRunner,
      {} as IdempotencyRunner,
      reconcile as unknown as ReconcileOrderPaymentUseCase,
      {} as ExpireOrderUseCase,
      {} as TakeOrderWalletPartUseCase,
    );

    await expect(
      useCase.execute('user-1', order.id, 'key-1', { paymentMethod: 'card' }),
    ).rejects.toMatchObject({
      code: ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
      details: { status: 'pending_payment', action: 'retry_payment' },
    });
  });
});
