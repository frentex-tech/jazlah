import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { OrderWallet } from '../ports/order-wallet.port';

/** One move as the fake records it: negative taken, positive given back. */
type FakeWalletMove = Readonly<{
  userId: string;
  orderId: string;
  amount: Money;
  reference: string;
}>;

/**
 * OrderWallet in memory (unit tests only): one balance per customer, moves once per
 * `take:`/`giveBack:` reference, WALLET_INSUFFICIENT beyond the balance. `enabled` false
 * refuses every take with a balance of 0, as the switched-off wallet does.
 */
export class InMemoryOrderWallet implements OrderWallet {
  readonly balances = new Map<string, Money>();
  moves: readonly FakeWalletMove[] = [];
  enabled = true;

  balanceOf(userId: string): Money {
    return this.balances.get(userId) ?? Money.zero();
  }

  take(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void> {
    if (this.seen(`take:${reference}`)) return Promise.resolve();
    const balance = this.enabled ? this.balanceOf(userId) : Money.zero();
    if (amount.isGreaterThan(balance)) {
      return Promise.reject(
        new AppError(ErrorCode.WALLET_INSUFFICIENT, {
          details: { balanceHalalas: balance.halalas },
        }),
      );
    }
    return this.move(
      userId,
      orderId,
      Money.zero().subtract(amount),
      `take:${reference}`,
    );
  }

  giveBack(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void> {
    if (this.seen(`giveBack:${reference}`)) return Promise.resolve();
    return this.move(userId, orderId, amount, `giveBack:${reference}`);
  }

  private seen(reference: string): boolean {
    return this.moves.some((move) => move.reference === reference);
  }

  private move(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void> {
    this.balances.set(userId, this.balanceOf(userId).add(amount));
    this.moves = [...this.moves, { userId, orderId, amount, reference }];
    return Promise.resolve();
  }
}
