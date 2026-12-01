import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

@Injectable()
export class ReadExpiredCapacityUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'expiredCapacity'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(vendorId: string, from: CalendarDate, to: CalendarDate) {
    return this.orders.expiredCapacity(vendorId, from, to, this.clock.now());
  }
}
