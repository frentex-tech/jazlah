import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { ExpireOrderUseCase } from './expire-order.use-case';
import { assertWalletPartFits } from '../domain/assert-wallet-part-fits';
import { PAYMENT_ATTEMPT_WINDOW_MS } from '../domain/payment-attempt-window-ms.constants';
import { walletHeldOf } from '../domain/wallet-held-of';
import { ReconcileOrderPaymentUseCase } from './reconcile-order-payment.use-case';
import { TakeOrderWalletPartUseCase } from './take-order-wallet-part.use-case';

@Injectable()
export class RetryOrderPaymentUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<
      OrderRepository,
      'findOfCustomer' | 'lockForWrite'
    >,
    @Inject(PAYMENT_REPOSITORY) private readonly payments: PaymentRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly providers: PaymentProviderService,
    private readonly transactions: TransactionRunner,
    private readonly idempotency: IdempotencyRunner,
    private readonly reconcile: ReconcileOrderPaymentUseCase,
    private readonly expiry: ExpireOrderUseCase,
    private readonly takeWallet: TakeOrderWalletPartUseCase,
  ) {}

  async execute(
    userId: string,
    orderId: string,
    key: string,
    body: {
      channel?: 'app' | 'web';
      locale?: 'ar' | 'en';
      paymentMethod: string;
      walletAmountHalalas?: number;
    },
  ) {
    const original = await this.orders.findOfCustomer(userId, orderId);
    if (original === null) throw new AppError(ErrorCode.NOT_FOUND);
    // Occasion payments go through …/occasions/{id}/pay (contract §7).
    if (original.orderType === 'occasion') {
      throw new AppError(ErrorCode.OCCASION_ACTION_NOT_ALLOWED, {
        details: { status: original.status, action: 'retry_payment' },
      });
    }
    const { order, checkedPaymentId, pendingPaymentId, status } =
      await this.reconcile.execute(original);
    const provider = this.providers.activeProvider;
    const { paymentMethod: method } = body;
    const webLocale =
      body.channel === 'web' ? (body.locale ?? 'ar') : undefined;
    const bodyHash = hashRequestBody(body);
    const outcome = await this.transactions
      .run(async () => {
        const stored = await this.idempotency.runOnce(
          'retry-order-payment',
          `${userId}:${orderId}:${key}`,
          async () => {
            const current = await this.orders.lockForWrite(order.id);
            if (
              current?.status !== 'pending_payment' ||
              current.expiresAt === null ||
              current.expiresAt < this.clock.now()
            ) {
              throw new AppError(ErrorCode.ORDER_NOT_PAYABLE);
            }
            if (method !== 'card' && method !== 'mada') {
              throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
                details: { method },
              });
            }
            const latest = await this.payments.latest(order.id);
            if (latest?.status === 'initiated') {
              const canRotate =
                provider !== undefined &&
                latest.id === checkedPaymentId &&
                this.clock.now().getTime() - latest.createdAt.getTime() >
                  PAYMENT_ATTEMPT_WINDOW_MS;
              if (canRotate) {
                const locked = await this.payments.lockForWrite(latest.id);
                if (locked?.status === 'initiated')
                  await this.payments.move(locked, 'cancelled');
              } else {
                if (
                  latest.method !== method ||
                  latest.webLocale !== webLocale
                ) {
                  throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
                    details: { paymentId: latest.id },
                  });
                }
                return { bodyHash, paymentId: latest.id };
              }
            }
            if (provider === undefined) {
              throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
                details: { method },
              });
            }
            // A new attempt may pay part from the wallet; the card takes the rest.
            const walletPart = Money.of(body.walletAmountHalalas ?? 0);
            let payable = current;
            if (walletPart.halalas > 0) {
              assertWalletPartFits(
                walletPart,
                current.total.subtract(walletHeldOf(current)),
              );
              payable = await this.takeWallet.execute(current, walletPart, key);
            }
            const created = await this.payments.create(
              {
                orderId,
                provider,
                method,
                ...(webLocale ? { webLocale } : {}),
                amount: payable.total.subtract(walletHeldOf(payable)),
                createdAt: new Date(
                  Math.max(
                    this.clock.now().getTime(),
                    (latest?.createdAt.getTime() ?? 0) + 1,
                  ),
                ),
              },
              key,
            );
            return { bodyHash, paymentId: created.id };
          },
        );
        if (stored.bodyHash !== bodyHash)
          throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        return stored;
      })
      .catch(async (error: unknown) => {
        if (
          error instanceof AppError &&
          error.code === ErrorCode.ORDER_NOT_PAYABLE
        ) {
          await this.expiry.execute(order.id);
        }
        throw error;
      });
    const [updated, payment] = await Promise.all([
      this.orders.findOfCustomer(userId, orderId),
      this.payments.find(outcome.paymentId),
    ]);
    if (updated === null || payment === null)
      throw new AppError(ErrorCode.NOT_FOUND);
    return {
      order: updated,
      payment,
      knownStatus: checkedPaymentId === payment.id ? status : undefined,
      deferSession:
        pendingPaymentId === payment.id &&
        checkedPaymentId === null &&
        payment.redirectUrl === null,
    };
  }
}
