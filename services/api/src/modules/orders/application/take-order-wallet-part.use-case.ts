import { Inject, Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import type { Order } from '../domain/order.type';
import {
  ORDER_REPOSITORY,
  type OrderRepository,
} from '../domain/ports/order.repository.port';
import {
  ORDER_WALLET,
  type OrderWallet,
} from '../domain/ports/order-wallet.port';

/**
 * Pays part (or all) of an order from the customer's wallet, for placement and a new
 * payment attempt: the wallet moves once per order and attempt key, and the order
 * records what it holds. Call with the order locked, inside its transaction, before the
 * online part is created (that part is the total less what the wallet holds).
 * WALLET_INSUFFICIENT from the wallet rolls the attempt back. Zero takes nothing.
 */
@Injectable()
export class TakeOrderWalletPartUseCase {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orders: Pick<OrderRepository, 'setWalletParts'>,
    @Inject(ORDER_WALLET) private readonly wallet: OrderWallet,
  ) {}

  async execute(
    order: Order,
    amount: Money,
    attemptKey: string,
  ): Promise<Order> {
    if (amount.halalas === 0) return order;
    await this.wallet.take(
      order.userId,
      order.id,
      amount,
      `${order.id}:${attemptKey}`,
    );
    return this.orders.setWalletParts(
      order.id,
      order.wallet.add(amount),
      order.walletRestored,
      order.walletGivenBack,
    );
  }
}
