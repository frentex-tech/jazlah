import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import {
  ORDER_WALLET,
  type OrderWallet,
} from '../domain/ports/order-wallet.port';
import { walletHeldOf } from '../domain/wallet-held-of';

/**
 * Gives back what an order holds from the wallet: an unpaid one when its online part failed
 * or was cancelled, or it expired; a paid one when it is rejected or returned, recorded also
 * as `walletGivenBack` (a refund). Under the order's lock: what is given back is
 * recorded on the order, so a second call gives nothing (and the wallet itself moves
 * once per reference, the amount taken so far). Null for an unknown order.
 */
@Injectable()
export class RestoreOrderWalletPartUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<
      OrderRepository,
      'lockForWrite' | 'setWalletParts'
    >,
    @Inject(ORDER_WALLET) private readonly wallet: OrderWallet,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  execute(orderId: string): Promise<Order | null> {
    return this.transactions.run(async () => {
      const order = await this.orders.lockForWrite(orderId);
      if (order === null) return null;
      const held = walletHeldOf(order);
      if (held.halalas <= 0) return order;
      await this.wallet.giveBack(
        order.userId,
        order.id,
        held,
        `${order.id}:${order.wallet.halalas}`,
      );
      // Past `pending_payment` the order was paid: what comes back now (a reject, a return) is a refund (QA R-M-1).
      const paid = order.status !== 'pending_payment';
      return this.orders.setWalletParts(
        order.id,
        order.wallet,
        order.wallet,
        paid ? order.walletGivenBack.add(held) : order.walletGivenBack,
      );
    });
  }
}
