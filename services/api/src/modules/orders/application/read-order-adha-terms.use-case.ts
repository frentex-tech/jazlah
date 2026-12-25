import { Inject, Injectable } from '@nestjs/common';
import type { Order } from '../domain/order.type';
import type { OrderAdhaTerms } from '../domain/order-adha-terms.type';
import {
  ORDER_ADHA_SLOTS,
  type OrderAdhaSlots,
} from '../domain/ports/order-adha-slots.port';

/**
 * An order's Eid al-Adha slot and cancel deadline (contract §4.6), with the hours fixed on
 * the order when placed (QA ADH-F4; the season's now for none saved, or for a new order:
 * `adhaCancelHoursBefore` left out); null for any other order.
 */
@Injectable()
export class ReadOrderAdhaTermsUseCase {
  constructor(
    @Inject(ORDER_ADHA_SLOTS) private readonly slots: OrderAdhaSlots,
  ) {}

  execute(
    order: Pick<Order, 'adhaSlotId' | 'adhaCancelHoursBefore'>,
  ): Promise<OrderAdhaTerms | null> {
    return order.adhaSlotId === null
      ? Promise.resolve(null)
      : this.slots.termsOf(
          order.adhaSlotId,
          order.adhaCancelHoursBefore ?? null,
        );
  }
}
