import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { TransitionOrderUseCase } from './transition-order.use-case';

/** Expires an order under its lock, then the payment lock, before capacity is released. */
@Injectable()
export class ExpireOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'lockForWrite'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'latest' | 'lockForWrite' | 'move'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(TransitionOrderUseCase)
    private readonly transition: Pick<TransitionOrderUseCase, 'execute'>,
  ) {}

  execute(id: string, vendorId?: string): Promise<Order | null> {
    return this.transactions.run(async () => {
      const order = await this.orders.lockForWrite(id, vendorId);
      if (
        order?.status !== 'pending_payment' ||
        order.expiresAt === null ||
        order.expiresAt >= this.clock.now()
      ) {
        return order;
      }
      const latest = await this.payments.latest(order.id);
      if (latest?.status === 'initiated') {
        const locked = await this.payments.lockForWrite(latest.id);
        if (locked?.status === 'initiated')
          await this.payments.move(locked, 'cancelled');
      }
      return this.transition.execute(order.id, 'cancelled', {
        type: 'system',
        id: null,
      });
    });
  }
}
