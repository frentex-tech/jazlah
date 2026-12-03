import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { LockOrderUseCase, type OrderTransitionActor } from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { Shipment } from '../domain/shipment.type';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';

@Injectable()
export class AssignShipmentUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly lockOrder: LockOrderUseCase,
    private readonly audit: AuditLogWriter,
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
      return updated;
    });
  }
}
