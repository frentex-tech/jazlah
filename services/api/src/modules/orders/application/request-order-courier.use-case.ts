import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Order } from '../domain/order.type';
import type { OrderOperationsActor } from '../domain/order-operations-actor.type';
import { ORDER_OPERATION_AUDIT } from '../domain/order-operation-audit.constants';
import { ScopeOrderOperationUseCase } from './scope-order-operation.use-case';

/** Manual ops alert only. Shipment creation remains exclusively in the existing ready hook. */
@Injectable()
export class RequestOrderCourierUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    private readonly scope: ScopeOrderOperationUseCase,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
  ) {}
  execute(id: string, actor: OrderOperationsActor): Promise<Order> {
    return this.transactions.run(async () => {
      const order = await this.scope.execute(id, actor);
      if (order.status !== 'ready' || order.fulfilment !== 'delivery')
        throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED);
      await this.audit.write({
        actorId: actor.id,
        ...ORDER_OPERATION_AUDIT.courierRequested,
        entityId: id,
      });
      runAfterCommit(() =>
        this.realtime.emitTo('admin:orders', REALTIME_EVENTS.orderUpdated, {
          orderId: id,
          status: order.status,
          action: 'courier_requested',
        }),
      );
      return order;
    });
  }
}
