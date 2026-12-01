import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  PaymentProviderService,
  type ProviderStatus,
} from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { ApplyPaymentStatusUseCase } from './apply-payment-status.use-case';
import { ExpireOrderUseCase } from './expire-order.use-case';

const STATUS_INTERVAL_MS = 10_000;

@Injectable()
export class ReconcileOrderPaymentUseCase {
  private readonly logger = new Logger(ReconcileOrderPaymentUseCase.name);
  private readonly nextCheck = new Map<string, number>();

  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'findById'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<PaymentRepository, 'latest'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ExpireOrderUseCase)
    private readonly expiry: Pick<ExpireOrderUseCase, 'execute'>,
    private readonly providers: PaymentProviderService,
    @Inject(ApplyPaymentStatusUseCase)
    private readonly apply: Pick<ApplyPaymentStatusUseCase, 'execute'>,
  ) {}

  async execute(order: Order): Promise<{
    order: Order;
    checkedPaymentId: string | null;
    pendingPaymentId: string | null;
    status?: ProviderStatus | null;
  }> {
    const unchecked = { order, checkedPaymentId: null, pendingPaymentId: null };
    if (order.status !== 'pending_payment') return unchecked;
    const now = this.clock.now();
    if (order.expiresAt !== null && order.expiresAt < now) {
      return {
        ...unchecked,
        order: (await this.expiry.execute(order.id)) ?? order,
      };
    }
    const payment = await this.payments.latest(order.id);
    if (payment?.status !== 'initiated') return unchecked;
    const timestamp = now.getTime();
    for (const [id, until] of this.nextCheck) {
      if (until > timestamp) break;
      this.nextCheck.delete(id);
    }
    const pending = { ...unchecked, pendingPaymentId: payment.id };
    if (this.nextCheck.has(payment.id)) return pending;
    this.nextCheck.set(payment.id, timestamp + STATUS_INTERVAL_MS);
    try {
      const verified = await this.providers
        .forProvider(payment.provider)
        .getStatus(
          payment.providerRef === null
            ? { merchantReferenceId: payment.id }
            : { providerRef: payment.providerRef },
        );
      if (verified !== null) {
        await this.apply.execute(payment, verified);
        return {
          ...pending,
          order: (await this.orders.findById(order.id)) ?? order,
          checkedPaymentId: payment.id,
          status: verified,
        };
      }
      return { ...pending, checkedPaymentId: payment.id, status: null };
    } catch (error) {
      if (!(
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      ))
        throw error;
      this.logger.warn(
        { orderId: order.id, paymentId: payment.id },
        'Payment status unavailable',
      );
    }
    return pending;
  }
}
