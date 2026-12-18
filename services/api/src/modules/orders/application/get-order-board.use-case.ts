import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import type { OrderBoard } from '../domain/order-board.type';
import { ORDER_STATUSES } from '../domain/order-statuses.constants';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * The admin's orders board (ADM-DSH-2, issue #114): every order due on a fulfilment day,
 * of every store or one, in a column per status (empty ones too), oldest first.
 */
@Injectable()
export class GetOrderBoardUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY) private readonly orders: OrderRepository,
  ) {}

  async execute(date: CalendarDate, vendorId?: string): Promise<OrderBoard> {
    const orders = await this.orders.listOldestFirst({
      fulfilmentDate: date,
      vendorId,
    });
    return {
      date,
      columns: ORDER_STATUSES.map((status) => ({
        status,
        orders: orders.filter((order) => order.status === status),
      })),
    };
  }
}
