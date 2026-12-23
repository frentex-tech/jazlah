import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  CapacityService,
  SchedulingService,
  type AvailableDaysRequest,
} from '@modules/scheduling';
import type { TimeWindow } from '../domain/time-window.type';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * Moves an order to another fulfilment day checked against `request` (the scheduling
 * engine's cut-off, closed days and day capacity: DAY_FULL, DAY_NOT_AVAILABLE;
 * RESCHEDULE_SAME_DAY for its own day), with its place in the vendor's day capacity and
 * the day's window. For the admin's delivery reschedule (`RescheduleOrderUseCase`) and a
 * cooking job's (KIT-API-2). Caller owns the transaction and order lock; capacity is
 * locked only after that root.
 */
@Injectable()
export class MoveOrderDayUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(forwardRef(() => CapacityService))
    private readonly capacity: Pick<CapacityService, 'release' | 'reserve'>,
    @Inject(forwardRef(() => SchedulingService))
    private readonly scheduling: Pick<SchedulingService, 'assertDayAvailable'>,
  ) {}

  async execute(
    order: Order,
    date: string,
    request: AvailableDaysRequest,
  ): Promise<Order> {
    if (date === order.fulfilmentDate)
      throw new AppError(ErrorCode.RESCHEDULE_SAME_DAY);
    const day = await this.scheduling.assertDayAvailable(request, date);
    // Lock capacity days consistently across opposite reschedules; reserve/release are transactional.
    const release = () =>
      this.capacity.release({
        vendorId: order.vendorId,
        date: order.fulfilmentDate,
        carcasses: order.carcasses,
      });
    const reserve = () =>
      this.capacity.reserve({
        vendorId: order.vendorId,
        date,
        carcasses: order.carcasses,
      });
    if (date < order.fulfilmentDate) {
      await reserve();
      await release();
    } else {
      await release();
      await reserve();
    }
    const window: TimeWindow | null = day.window;
    return this.orders.reschedule(order.id, date, window);
  }
}
