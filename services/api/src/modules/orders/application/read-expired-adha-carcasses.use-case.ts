import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';

/**
 * The carcasses of a vendor's unpaid Adha orders past their expiry now, by slot (#131):
 * what scheduling's slot bookings still count but the slot's remaining leaves out, as
 * `ReadExpiredCapacityUseCase` does for days.
 */
@Injectable()
export class ReadExpiredAdhaCarcassesUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'expiredAdhaCarcasses'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    vendorId: string,
    slotIds: readonly string[],
  ): Promise<Map<string, number>> {
    return this.orders.expiredAdhaCarcasses(
      vendorId,
      slotIds,
      this.clock.now(),
    );
  }
}
