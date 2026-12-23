import { shipmentStatusForOrder } from '../domain/shipment-status-for-order';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { DeliveryProviderService } from '@integrations/delivery';
import {
  ORDER_KITCHEN_PICKUP,
  walletHeldOf,
  type Order,
  type OrderKitchenPickupReader,
  type OrderTransitionEffect,
} from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import { DispatchShipmentUseCase } from './dispatch-shipment.use-case';

/**
 * Transactional ready listener: database work only under the caller's order lock. A
 * cooking order's shipment leaves from its job's kitchen (`ORDER_KITCHEN_PICKUP`,
 * contract kitchens.md §6), any other from the store.
 */
@Injectable()
export class EnsureOrderShipmentUseCase implements OrderTransitionEffect {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly providers: DeliveryProviderService,
    private readonly dispatch: DispatchShipmentUseCase,
    @Optional()
    @Inject(ORDER_KITCHEN_PICKUP)
    private readonly kitchens?: OrderKitchenPickupReader,
  ) {}
  async apply(order: Order): Promise<void> {
    if (order.fulfilment !== 'delivery') return;
    const existing = await this.shipments.activeOfOrder(order.id);
    const mirroredStatus = shipmentStatusForOrder(order.status);
    // The order transition still holds its root lock and transaction here: a throw
    // rolls back the attempted status, history, audit and any pending events.
    if (mirroredStatus !== null && existing === null) {
      throw new AppError(ErrorCode.ORDER_SHIPMENT_REQUIRED);
    }
    if (existing !== null && mirroredStatus !== null) {
      await this.shipments.change(
        existing.id,
        mirroredStatus,
        order.history.at(-1)?.actorId ?? null,
      );
      return;
    }
    if (order.status === 'cancelled') {
      if (existing !== null) {
        await this.shipments.change(existing.id, order.status, null);
        runAfterCommit(() =>
          this.providers
            .forProvider(existing.provider)
            .cancelShipment(existing.id, existing.externalId),
        );
      }
      return;
    }
    if (order.status !== 'ready' || existing !== null) return;
    if (order.address === null) throw new AppError(ErrorCode.CONFLICT);
    const kitchen = (await this.kitchens?.kitchenPickupOf(order.id)) ?? null;
    const shipment = await this.shipments.create({
      orderId: order.id,
      vendorId: order.vendorId,
      provider: this.providers.activeProvider,
      // The cash to collect: what the wallet part still held has not paid already.
      codAmountHalalas:
        order.paymentMethod === 'cod'
          ? order.total.subtract(walletHeldOf(order)).halalas
          : 0,
      attempts: (await this.shipments.countOfOrder(order.id)) + 1,
      deliveryDate: order.fulfilmentDate,
      window: order.window,
      pickupPoint:
        kitchen === null
          ? {
              kind: 'vendor',
              id: order.vendorId,
              name: order.vendor.name.ar,
              phone: order.vendor.phone,
              latitude: order.vendor.location?.latitude ?? null,
              longitude: order.vendor.location?.longitude ?? null,
              address: order.vendor.city,
            }
          : { kind: 'kitchen', ...kitchen },
      deliveryAddress: {
        name: order.customer.name,
        phone: order.customer.phone,
        latitude: order.address.location.latitude,
        longitude: order.address.location.longitude,
        city: order.address.city,
        district: order.address.district,
        street: order.address.street,
        building: order.address.building,
        instructions: order.address.driverInstructions,
      },
    });
    runAfterCommit(() => this.dispatch.execute(shipment.id));
  }
}
