import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { LockOrderUseCase, type OrderTransitionActor } from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { Shipment } from '../domain/shipment.type';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';

/**
 * Gives an active shipment of a ready (or failed) order its courier, audited, and tells
 * the customer who is coming (`courier_assigned`, through the outbox in the same
 * transaction; DLV-DSH-1). Assigning the same courier again changes nothing.
 */
@Injectable()
export class AssignShipmentUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly lockOrder: LockOrderUseCase,
    private readonly audit: AuditLogWriter,
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}
  async execute(
    id: string,
    courier: { courierName: string; courierPhone: string },
    actor: OrderTransitionActor,
  ): Promise<Shipment> {
    const vendorId = actor.type === 'vendor' ? actor.vendorId : undefined;
    const found = await this.shipments.find(id, vendorId);
    if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(found.orderId, vendorId);
      const shipment = await this.shipments.find(id, vendorId);
      if (shipment === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (
        !shipment.active ||
        !['created', 'assigned'].includes(shipment.status) ||
        !['ready', 'delivery_failed'].includes(order.status)
      )
        throw new AppError(ErrorCode.CONFLICT);
      if (
        shipment.status === 'assigned' &&
        shipment.courierName === courier.courierName &&
        shipment.courierPhone === courier.courierPhone
      )
        return shipment;
      const updated = await this.shipments.change(
        id,
        'assigned',
        actor.id,
        courier,
      );
      await this.audit.write({
        actorId: actor.id,
        action: DELIVERY_AUDIT.assigned,
        entity: DELIVERY_AUDIT.entity,
        entityId: id,
      });
      await this.outbox.write(
        `shipment:${id}:assigned:${updated.history.length}`,
        'notifications.transactional',
        {
          userId: order.userId,
          orderId: order.id,
          kind: 'courier_assigned',
          courierName: courier.courierName,
        },
      );
      return updated;
    });
  }
}
