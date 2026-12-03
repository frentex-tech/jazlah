import { Inject, Injectable } from '@nestjs/common';
import { DeliveryProviderService } from '@integrations/delivery';
import { LockOrderUseCase } from '@modules/orders';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/** Invoked only after commit. A persisted claim prevents a second create after an ambiguous outcome. */
@Injectable()
export class DispatchShipmentUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly providers: DeliveryProviderService,
    private readonly transactions: TransactionRunner,
    private readonly lockOrder: LockOrderUseCase,
  ) {}
  async execute(id: string): Promise<void> {
    const shipment = await this.shipments.find(id);
    if (shipment === null || !shipment.active || shipment.dispatchedAt !== null)
      return;
    const claimed = await this.transactions.run(async () => {
      await this.lockOrder.execute(shipment.orderId);
      return this.shipments.claimDispatch(id);
    });
    const provider = this.providers.forProvider(shipment.provider);
    if (!claimed) {
      // An earlier create may have succeeded: query that provider, never blindly create again.
      await provider.getStatus(shipment.id, shipment.externalId);
      return;
    }
    const result = await provider.createShipment({
      shipmentId: shipment.id,
      orderId: shipment.orderId,
      pickupPoint: shipment.pickupPoint,
      deliveryAddress: shipment.deliveryAddress,
      codAmountHalalas: shipment.codAmountHalalas,
    });
    await this.transactions.run(async () => {
      await this.lockOrder.execute(shipment.orderId);
      await this.shipments.recordDispatch(id, result.externalId);
    });
  }
}
