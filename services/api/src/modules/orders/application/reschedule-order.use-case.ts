import { Inject, Injectable } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import { MoveOrderDayUseCase } from './move-order-day.use-case';
import { rescheduleDaysRequestOf } from './reschedule-days-request-of';

/** A ready or failed delivery to another day (`MoveOrderDayUseCase`). Caller owns the transaction and order lock; capacity is locked only after that root. */
@Injectable()
export class RescheduleOrderUseCase {
  constructor(
    @Inject(MoveOrderDayUseCase)
    private readonly move: Pick<MoveOrderDayUseCase, 'execute'>,
  ) {}
  async execute(order: Order, date: string): Promise<Order> {
    return this.move.execute(order, date, rescheduleDaysRequestOf(order));
  }
}
