import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { RestoreOrderWalletPartUseCase } from './restore-order-wallet-part.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';

@Injectable()
export class ExpireOrdersForDayUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'lockExpiredForDay'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'latest' | 'lockForWrite' | 'move'
    >,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly transactions: TransactionRunner,
    private readonly transition: TransitionOrderUseCase,
    private readonly restoreWallet: RestoreOrderWalletPartUseCase,
  ) {}

  execute(vendorId: string, date: CalendarDate): Promise<void> {
    return this.transactions.run(async () => {
      // Lock all existing order rows, then all their open payments, before any
      // transition locks the capacity row. Placement reserves after these releases.
      const orderIds = await this.orders.lockExpiredForDay(
        vendorId,
        date,
        this.clock.now(),
      );
      for (const id of orderIds) {
        const open = await this.payments.latest(id);
        if (open?.status === 'initiated') {
          const locked = await this.payments.lockForWrite(open.id);
          if (locked?.status === 'initiated')
            await this.payments.move(locked, 'cancelled');
        }
      }
      for (const id of orderIds) {
        await this.restoreWallet.execute(id);
        await this.transition.execute(id, 'cancelled', {
          type: 'system',
          id: null,
        });
      }
    });
  }
}
