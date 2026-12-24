import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  SchedulingService,
  type AvailableDaysRequest,
  type CheckoutDay,
} from '@modules/scheduling';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { rescheduleDaysRequestOf } from './reschedule-days-request-of';

/**
 * The days an order may be rescheduled to (QA6): the same days and reasons
 * `RescheduleOrderUseCase` accepts or refuses, without the order's current day (an Adha
 * order keeps it: another slot of the day is a move, #131).
 * NOT_FOUND for an unknown order, ORDER_NOT_RESCHEDULABLE as the reschedule. `requestOf`
 * defaults to the reschedule's (`rescheduleDaysRequestOf`); a cooking job's days (KIT-API-2)
 * pass the request its own reschedule moves the order with.
 */
@Injectable()
export class ListRescheduleDaysUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
    @Inject(forwardRef(() => SchedulingService))
    private readonly scheduling: Pick<SchedulingService, 'availableDays'>,
  ) {}

  async execute(
    orderId: string,
    requestOf: (order: Order) => AvailableDaysRequest = rescheduleDaysRequestOf,
  ): Promise<CheckoutDay[]> {
    const order = await this.orders.findById(orderId);
    if (order === null) throw new AppError(ErrorCode.NOT_FOUND);
    const days = await this.scheduling.availableDays(requestOf(order));
    return days.filter(
      (day) => order.adhaSlotId !== null || day.date !== order.fulfilmentDate,
    );
  }
}
