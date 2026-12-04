import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { Order } from '../domain/order.type';
import type { OrderOperationsActor } from '../domain/order-operations-actor.type';
import { ScopeOrderOperationUseCase } from './scope-order-operation.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';
@Injectable()
export class AcceptVendorOrderUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly scope: ScopeOrderOperationUseCase,
    @Inject(forwardRef(() => TransitionOrderUseCase))
    private readonly transition: TransitionOrderUseCase,
  ) {}
  execute(id: string, actor: OrderOperationsActor): Promise<Order> {
    return this.transactions.run(async () => {
      const order = await this.scope.execute(id, actor);
      if (order.status !== 'new' || order.paymentMethod !== 'cod')
        throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED);
      return this.transition.execute(id, 'confirmed', actor);
    });
  }
}
