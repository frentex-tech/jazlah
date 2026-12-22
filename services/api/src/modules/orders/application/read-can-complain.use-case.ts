import { Inject, Injectable, Optional } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import {
  ORDER_COMPLAINT_EVENTS,
  type OrderComplaintEvents,
} from '../domain/ports/order-complaint-events.port';

/**
 * The customer detail's `canComplain`, from the complaints module (`ORDER_COMPLAINT_EVENTS`,
 * which owns the rules). False when it is not bound (a test app without it).
 */
@Injectable()
export class ReadCanComplainUseCase {
  constructor(
    @Optional()
    @Inject(ORDER_COMPLAINT_EVENTS)
    private readonly complaints?: OrderComplaintEvents,
  ) {}

  async execute(order: Order): Promise<boolean> {
    return (await this.complaints?.canComplainAbout(order)) ?? false;
  }
}
