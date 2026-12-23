import { Inject, Injectable } from '@nestjs/common';
import type {
  OrderKitchenPickup,
  OrderKitchenPickupReader,
} from '@modules/orders';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';

/**
 * The orders' `ORDER_KITCHEN_PICKUP` (contract kitchens.md §6): the kitchen a cooking
 * order's shipment leaves from, its Arabic name, phone, point and address; null without
 * a job or a kitchen. Reads only.
 */
@Injectable()
export class ReadKitchenPickupUseCase implements OrderKitchenPickupReader {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findOfOrder'>,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'findOn'>,
  ) {}

  async kitchenPickupOf(orderId: string): Promise<OrderKitchenPickup | null> {
    const job = await this.jobs.findOfOrder(orderId);
    if (job?.kitchen == null) return null;
    const kitchen = await this.kitchens.findOn(job.kitchen.id, job.dueDate);
    return kitchen === null
      ? null
      : {
          id: kitchen.id,
          name: kitchen.name.ar,
          phone: kitchen.phone,
          latitude: kitchen.latitude,
          longitude: kitchen.longitude,
          address: kitchen.address,
        };
  }
}
