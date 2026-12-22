import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { OrderTimelineEvent, OrderWalletEvents } from '@modules/orders';

/**
 * The orders module's `OrderWalletEvents` on this ledger (QA H-6): the order's wallet
 * part taken (`order_payment`) and given back (`payment_restored`), oldest first. Its
 * wallet refunds are the order's refunds already, so they are left out here.
 */
@Injectable()
export class LedgerOrderWalletEvents implements OrderWalletEvents {
  constructor(private readonly db: DbContext) {}

  async walletEventsOf(orderId: string): Promise<OrderTimelineEvent[]> {
    try {
      const rows = await this.db.client.walletTransaction.findMany({
        where: { orderId, kind: { in: ['order_payment', 'payment_restored'] } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      return rows.map((row) => ({
        at: row.createdAt,
        kind:
          row.kind === 'order_payment'
            ? ('wallet_paid' as const)
            : ('wallet_restored' as const),
        detail: null,
        state: null,
        amount: Money.of(Math.abs(row.amountHalalas)),
        actorId: row.actorId,
      }));
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
