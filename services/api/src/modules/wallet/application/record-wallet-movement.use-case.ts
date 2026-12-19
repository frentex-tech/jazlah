import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { balanceAfter } from '../domain/balance-after';
import type { RecordedMovement } from '../domain/recorded-movement.type';
import type { WalletMovement } from '../domain/wallet-movement.type';
import {
  WALLET_REPOSITORY,
  type WalletRepository,
} from '../domain/ports/wallet.repository.port';

/**
 * Moves a customer's balance once per cause, exported for checkout, refunds and admin
 * cancellation. Under the wallet's row lock: a cause already recorded answers its first
 * entry (`applied` false) and moves nothing; otherwise the entry is added and the
 * balance set. Two debits at once queue on the lock, so the second sees the first and
 * is WALLET_INSUFFICIENT (`details.balanceHalalas`) rather than overdrawing. Joins the
 * caller's transaction, so the movement commits or rolls back with the order or refund.
 * A zero amount is a programming error (RangeError).
 */
@Injectable()
export class RecordWalletMovementUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY) private readonly wallets: WalletRepository,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  execute(movement: WalletMovement): Promise<RecordedMovement> {
    if (movement.amount.halalas === 0) {
      throw new RangeError('A wallet movement moves money');
    }
    return this.transactions.run(async () => {
      const wallet = await this.wallets.lockForWrite(movement.userId);
      const first = await this.wallets.findByReference(
        movement.referenceType,
        movement.referenceId,
      );
      if (first !== null) {
        return { entry: first, applied: false };
      }
      const entry = await this.wallets.append(
        wallet,
        movement,
        balanceAfter(wallet.balance, movement.amount),
      );
      return { entry, applied: true };
    });
  }
}
