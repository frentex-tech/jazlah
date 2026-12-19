import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { CharityWallet } from '../ports/charity-wallet.port';

/** CharityWallet on an in-memory balance that records each take (unit tests only). */
export class InMemoryCharityWallet implements CharityWallet {
  enabled = true;
  balance = Money.zero();
  taken: { userId: string; contributionId: string; amount: number }[] = [];

  isEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }

  take(userId: string, contributionId: string, amount: Money): Promise<void> {
    if (amount.isGreaterThan(this.balance)) {
      throw new AppError(ErrorCode.WALLET_INSUFFICIENT, {
        details: { balanceHalalas: this.balance.halalas },
      });
    }
    this.balance = this.balance.subtract(amount);
    this.taken.push({ userId, contributionId, amount: amount.halalas });
    return Promise.resolve();
  }
}
