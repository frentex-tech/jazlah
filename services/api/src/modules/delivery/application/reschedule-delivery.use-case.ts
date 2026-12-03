import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { DeliveryProviderService } from '@integrations/delivery';
import {
  LockOrderUseCase,
  RescheduleOrderUseCase,
  type OrderTransitionActor,
} from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { Shipment } from '../domain/shipment.type';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';
import { EnsureOrderShipmentUseCase } from './ensure-order-shipment.use-case';

/** Rescheduling preserves delivery_failed until the new courier actually starts its retry. */
@Injectable()
export class RescheduleDeliveryUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly lockOrder: LockOrderUseCase,
    private readonly reschedule: RescheduleOrderUseCase,
    private readonly ensure: EnsureOrderShipmentUseCase,
    private readonly providers: DeliveryProviderService,
    private readonly audit: AuditLogWriter,
  ) {}
  execute(
    id: string,
    date: string,
    actor: Extract<OrderTransitionActor, { type: 'admin' }>,
  ): Promise<Shipment | null> {
    return this.transactions.run(async () => {
      const order = await this.lockOrder.execute(id);
      const updated = await this.reschedule.execute(order, date);
      const previous = await this.shipments.activeOfOrder(id);
      if (previous !== null) {
        await this.shipments.change(previous.id, 'cancelled', actor.id);
        runAfterCommit(() =>
          this.providers
            .forProvider(previous.provider)
            .cancelShipment(previous.id, previous.externalId),
        );
      }
      // Same order status and its history stay truthful; a failed delivery retries from failed.
      await this.ensure.apply({ ...updated, status: 'ready' });
      const shipment = await this.shipments.activeOfOrder(id);
      await this.audit.write({
        actorId: actor.id,
        action: DELIVERY_AUDIT.rescheduled,
        entity: 'order',
        entityId: id,
        metadata: { fromDate: order.fulfilmentDate, toDate: date },
      });
      return shipment;
    });
  }
}
