import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import { ExpireOrderUseCase } from './expire-order.use-case';

/**
 * Expires unpaid orders past their payment window that still hold a wallet part, so the
 * part is back in the wallet without anyone reading the order (other unpaid orders keep
 * expiring when read, as before). Each order in its own transaction, through
 * `ExpireOrderUseCase`, which checks again under the lock: a second pass, or a retry of
 * this one, changes nothing. Returns how many it looked at, up to `limit`.
 */
@Injectable()
export class ReleaseWalletHoldsUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'overdueHoldingWallet'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ExpireOrderUseCase)
    private readonly expiry: Pick<ExpireOrderUseCase, 'execute'>,
  ) {}

  async execute(limit: number, signal?: AbortSignal): Promise<number> {
    const ids = await this.orders.overdueHoldingWallet(this.clock.now(), limit);
    for (const id of ids) {
      if (signal?.aborted === true) break;
      await this.expiry.execute(id);
    }
    return ids.length;
  }
}
