import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdhaOrderFilter } from '../domain/adha-order-filter.type';
import type { AdhaSlotLineSum } from '../domain/adha-slot-line-sum.type';
import {
  ADHA_ORDER_REPOSITORY,
  type AdhaOrderRepository,
} from '../domain/ports/adha-order.repository.port';

/**
 * The carcasses booked in Eid al-Adha slots now (ADH-API-1 #131, contract §3.2 and §5.1),
 * by slot, vendor and product: orders not cancelled, an unpaid one past `expiresAt` released.
 */
@Injectable()
export class SumAdhaBookingsUseCase {
  constructor(
    @Inject(ADHA_ORDER_REPOSITORY)
    private readonly orders: Pick<AdhaOrderRepository, 'sumLines'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(filter: AdhaOrderFilter): Promise<AdhaSlotLineSum[]> {
    return this.orders.sumLines(filter, this.clock.now());
  }
}
