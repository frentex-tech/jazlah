import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Money } from '@common/money/money';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { LockOrderUseCase } from './lock-order.use-case';

/**
 * Sets the cash part of a card-paid order (`codPart`, contract §6.2): an occasion balance
 * chosen as cash on delivery (`choose_cod_balance`), collected at delivery or pickup.
 * Under the order's lock, in the caller's transaction. A cancelled order, or a COD order
 * (whose cash part is worked out from its total), answers ORDER_TRANSITION_NOT_ALLOWED
 * (`details.from` its status): the closest existing code for "not in this state".
 */
@Injectable()
export class SetOrderCashPartUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'setCodPart'>,
  ) {}

  execute(orderId: string, amount: Money): Promise<Order> {
    if (amount.halalas < 0) throw new RangeError('A cash part is not negative');
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(orderId);
      if (order.status === 'cancelled' || order.paymentMethod === 'cod') {
        throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
          details: { from: order.status },
        });
      }
      return this.orders.setCodPart(order.id, amount);
    });
  }
}
