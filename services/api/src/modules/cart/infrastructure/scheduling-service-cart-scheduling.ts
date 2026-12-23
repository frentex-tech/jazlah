import { Injectable } from '@nestjs/common';
import { adhaDemandOf, SchedulingService } from '@modules/scheduling';
import type { CartSlot } from '../domain/cart-slot.type';
import type { PickupPoint } from '../domain/pickup-point.type';
import type { CartScheduling } from '../domain/ports/cart-scheduling.port';

/** `CartScheduling` on the scheduling module's `SchedulingService`. */
@Injectable()
export class SchedulingServiceCartScheduling implements CartScheduling {
  constructor(private readonly scheduling: SchedulingService) {}

  async assertDayAvailable(
    request: Parameters<CartScheduling['assertDayAvailable']>[0],
  ): Promise<void> {
    await this.scheduling.assertDayAvailable(
      {
        vendorId: request.vendorId,
        method: request.method,
        orderTypes: request.orderTypes,
        ...(request.orderTypes.includes('adha')
          ? { adha: adhaDemandOf(request.lines) }
          : {}),
      },
      request.date,
      request.slotId,
    );
  }

  async pickupPoint(vendorId: string): Promise<PickupPoint> {
    return (await this.scheduling.pickupTerms(vendorId)).point;
  }

  async adhaSlot(slotId: string): Promise<CartSlot | null> {
    const slot = await this.scheduling.adhaSlot(slotId);
    return slot === null
      ? null
      : { id: slot.id, start: slot.start, end: slot.end };
  }
}
