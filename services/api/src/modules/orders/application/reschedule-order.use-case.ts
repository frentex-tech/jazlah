import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CapacityService, SchedulingService } from '@modules/scheduling';
import type { TimeWindow } from '../domain/time-window.type';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/** Caller owns the transaction and order lock; capacity is locked only after that root. */
@Injectable()
export class RescheduleOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(forwardRef(() => CapacityService))
    private readonly capacity: Pick<CapacityService, 'release' | 'reserve'>,
    @Inject(forwardRef(() => SchedulingService))
    private readonly scheduling: Pick<SchedulingService, 'assertDayAvailable'>,
  ) {}
  async execute(order: Order, date: string): Promise<Order> {
    if (
      order.fulfilment !== 'delivery' ||
      !['ready', 'delivery_failed'].includes(order.status) ||
      date === order.fulfilmentDate
    )
      throw new AppError(ErrorCode.CONFLICT);
    const day = await this.scheduling.assertDayAvailable(
      {
        vendorId: order.vendorId,
        method: 'delivery',
        orderTypes:
          order.orderType === 'mixed'
            ? ['ready_meat', 'carcass', 'cooked', 'occasion', 'adha']
            : [order.orderType],
      },
      date,
    );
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
