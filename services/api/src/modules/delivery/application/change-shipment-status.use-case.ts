import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { DeliveryProviderService } from '@integrations/delivery';
import {
  LockOrderUseCase,
  TransitionOrderUseCase,
  type OrderTransitionActor,
} from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { ShipmentStatus } from '../domain/shipment-status.type';
import type { Shipment } from '../domain/shipment.type';
import { assertShipmentTransition } from '../domain/shipment-state-machine';
import { orderStatusForShipment } from '../domain/order-status-for-shipment';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';

@Injectable()
export class ChangeShipmentStatusUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly lockOrder: LockOrderUseCase,
    private readonly transition: TransitionOrderUseCase,
    private readonly audit: AuditLogWriter,
    private readonly providers: DeliveryProviderService,
  ) {}
  async execute(
    id: string,
    status: ShipmentStatus,
    actor: OrderTransitionActor,
  ): Promise<Shipment> {
    const vendorId = actor.type === 'vendor' ? actor.vendorId : undefined;
    const found = await this.shipments.find(id, vendorId);
    if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(found.orderId, vendorId);
      const shipment = await this.shipments.find(id, vendorId);
      if (shipment === null) throw new AppError(ErrorCode.NOT_FOUND);
      if (shipment.status === status) return shipment;
      if (!shipment.active) throw new AppError(ErrorCode.CONFLICT);
      assertShipmentTransition(shipment.status, status, actor.type === 'admin');
      if (status === 'assigned' && shipment.courierName === null)
        throw new AppError(ErrorCode.CONFLICT);
      if (order.status === 'delivery_failed' && actor.type !== 'admin')
        throw new AppError(ErrorCode.CONFLICT);
      // Cancel only the shipment, not a paid order/refund. Rescheduling can replace it later.
      const to = orderStatusForShipment(status);
      if (
        to !== null &&
        order.status !== to &&
        !(to === 'picked_up' && order.status === 'delivery_failed')
      )
        await this.transition.execute(order.id, to, actor);
      const changed = await this.shipments.change(id, status, actor.id);
      await this.audit.write({
        actorId: actor.id,
        action: DELIVERY_AUDIT.changed,
        entity: DELIVERY_AUDIT.entity,
        entityId: id,
        metadata: { from: shipment.status, to: status },
      });
      if (status === 'cancelled')
        runAfterCommit(() =>
          this.providers
            .forProvider(shipment.provider)
            .cancelShipment(id, shipment.externalId),
        );
      return changed;
    });
  }
}
