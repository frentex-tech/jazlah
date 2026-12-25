import { Inject, Injectable } from '@nestjs/common';
import {
  ADHA_ORDER_REPOSITORY,
  type AdhaOrderRepository,
} from '../domain/ports/adha-order.repository.port';

/**
 * Lets go of Eid al-Adha slots about to be removed (QA ADH-F2, contract §2.2 and §7):
 * clears the slot of their cancelled orders, which hold no booking, so only a live order
 * still refuses the removal (the slot FK is RESTRICT). Inside the season save's
 * transaction; a cancelled order keeps its fulfilment date and answers no `adha` after.
 */
@Injectable()
export class ReleaseCancelledAdhaOrdersUseCase {
  constructor(
    @Inject(ADHA_ORDER_REPOSITORY)
    private readonly orders: Pick<AdhaOrderRepository, 'releaseCancelled'>,
  ) {}

  execute(slotIds: readonly string[]): Promise<number> {
    return this.orders.releaseCancelled(slotIds);
  }
}
