import { Inject, Injectable } from '@nestjs/common';
import type { OrderCourier, OrderCourierReader } from '@modules/orders';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/**
 * The orders' `OrderCourierReader`: the courier assigned to the order's active shipment
 * (AssignShipmentUseCase), or null before one is assigned or for an order with no
 * shipment (pickup).
 */
@Injectable()
export class ReadOrderCourierUseCase implements OrderCourierReader {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
  ) {}

  async courierOf(orderId: string): Promise<OrderCourier | null> {
    const shipment = await this.shipments.activeOfOrder(orderId);
    if (
      shipment === null ||
      shipment.courierName === null ||
      shipment.courierPhone === null
    ) {
      return null;
    }
    return { name: shipment.courierName, phone: shipment.courierPhone };
  }
}
