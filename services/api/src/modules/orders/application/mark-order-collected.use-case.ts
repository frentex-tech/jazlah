import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { Order } from '../domain/order.type';
import type { OrderOperationsActor } from '../domain/order-operations-actor.type';
import { ScopeOrderOperationUseCase } from './scope-order-operation.use-case';
import { TransitionOrderUseCase } from './transition-order.use-case';
@Injectable()
export class MarkOrderCollectedUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly scope: ScopeOrderOperationUseCase,
    @Inject(forwardRef(() => TransitionOrderUseCase))
    private readonly transition: TransitionOrderUseCase,
  ) {}
  execute(id: string, actor: OrderOperationsActor): Promise<Order> {
    return this.transactions.run(async () => {
      await this.scope.execute(id, actor);
      return this.transition.execute(id, 'collected', actor);
    });
  }
}
