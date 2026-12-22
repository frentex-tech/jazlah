import { Inject, Injectable } from '@nestjs/common';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { ORDER_AUDIT } from '../domain/order-audit-actions.constants';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { LockOrderUseCase } from './lock-order.use-case';

/**
 * An admin setting the order's internal note (ADM-DSH-2): blank clears it. Under the
 * order's lock (NOT_FOUND for none), audited with the note before and after; the same
 * note again changes nothing and writes no audit entry (QA H-5).
 */
@Injectable()
export class UpdateOrderInternalNoteUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(LockOrderUseCase)
    private readonly lockOrder: Pick<LockOrderUseCase, 'execute'>,
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'setInternalNote'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
  ) {}

  execute(
    orderId: string,
    note: string,
    actor: Readonly<{ id: string; ip: string | null }>,
  ): Promise<Order> {
    const next = note.trim() === '' ? null : note.trim();
    return this.transactions.run(async () => {
      const before = await this.lockOrder.execute(orderId);
      if (before.internalNote === next) return before;
      const order = await this.orders.setInternalNote(orderId, next);
      await this.audit.write({
        actorId: actor.id,
        ...ORDER_AUDIT.internalNoteChanged,
        entityId: orderId,
        entityLabel: order.number,
        before: { internalNote: before.internalNote },
        after: { internalNote: next },
        ip: actor.ip,
      });
      return order;
    });
  }
}
