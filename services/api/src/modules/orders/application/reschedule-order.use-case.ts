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
import { ExpireOrdersForDayUseCase } from './expire-orders-for-day.use-case';
import { rescheduleDaysRequestOf } from './reschedule-days-request-of';

/**
 * Moves a delivery to another day, its capacity with it. Caller owns the transaction and
 * order lock; capacity is locked only after that root. An Adha order (#131) moves from
 * its slot to `slotId`, a slot of a season day (ADHA_SLOT_REQUIRED without one,
 * DAY_NOT_AVAILABLE `NOT_SEASON_DAY` for another day, DAY_FULL when it is full), its
 * window the slot's; its own slot again is RESCHEDULE_SAME_DAY. A slot for any other
 * order is ADHA_SLOT_REQUIRED (`notAdhaCart`), checked first. The target day's expired
 * unpaid orders are cancelled before reserving (`ExpireOrdersForDayUseCase`). `request`
 * defaults to a ready or failed delivery's (ORDER_NOT_RESCHEDULABLE otherwise).
 */
@Injectable()
export class RescheduleOrderUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(forwardRef(() => CapacityService))
    private readonly capacity: Pick<CapacityService, 'release' | 'reserve'>,
    @Inject(forwardRef(() => SchedulingService))
    private readonly scheduling: Pick<SchedulingService, 'assertDayAvailable'>,
    @Inject(ExpireOrdersForDayUseCase)
    private readonly expireOrders: Pick<ExpireOrdersForDayUseCase, 'execute'>,
  ) {}
  async execute(
    order: Order,
    date: string,
    slotId: string | null = null,
    // A cooking job's reschedule (KIT-API-2) passes checkout's request for its order.
    request: AvailableDaysRequest = rescheduleDaysRequestOf(order),
  ): Promise<Order> {
    if (order.adhaSlotId === null && slotId !== null)
      throw new AppError(ErrorCode.ADHA_SLOT_REQUIRED, {
        details: { reason: 'notAdhaCart' },
      });
    if (
      order.adhaSlotId === null
        ? date === order.fulfilmentDate
        : slotId === order.adhaSlotId
    )
      throw new AppError(ErrorCode.RESCHEDULE_SAME_DAY);
    const day = await this.scheduling.assertDayAvailable(request, date, slotId);
    const newSlotId = order.adhaSlotId === null ? null : slotId;
    // As placing does: unpaid orders past their expiry free the target first, so the move
    // is not DAY_FULL while the days list shows room.
    await this.expireOrders.execute(order.vendorId, date);
    // Lock capacity rows in one order across opposite reschedules; reserve/release are transactional.
    const release = () =>
      this.capacity.release({
        vendorId: order.vendorId,
        date: order.fulfilmentDate,
        carcasses: order.carcasses,
        ...(order.adhaSlotId === null ? {} : { adhaSlotId: order.adhaSlotId }),
      });
    const reserve = () =>
      this.capacity.reserve({
        vendorId: order.vendorId,
        date,
        carcasses: order.carcasses,
        ...(newSlotId === null ? {} : { adhaSlotId: newSlotId }),
      });
    if (
      `${date} ${newSlotId ?? ''}` <
      `${order.fulfilmentDate} ${order.adhaSlotId ?? ''}`
    ) {
      await reserve();
      await release();
    } else {
      await release();
      await reserve();
    }
    const window: TimeWindow | null = day.window;
    return this.orders.reschedule(order.id, date, window, newSlotId);
  }
}
