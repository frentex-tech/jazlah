import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { AnimalDepositWallet } from '../ports/animal-deposit-wallet.port';

/** AnimalDepositWallet on an in-memory balance, once per animal each way (unit tests only). */
export class InMemoryAnimalDepositWallet implements AnimalDepositWallet {
  enabled = true;
  balance = Money.zero();
  readonly moves: {
    kind: 'take' | 'give_back';
    animalId: string;
    amount: number;
  }[] = [];

  isEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }

  take(_userId: string, animalId: string, amount: Money): Promise<void> {
    if (this.has('take', animalId)) return Promise.resolve();
    if (amount.isGreaterThan(this.balance)) {
      return Promise.reject(
        new AppError(ErrorCode.WALLET_INSUFFICIENT, {
          details: { balanceHalalas: this.balance.halalas },
        }),
      );
    }
    this.balance = this.balance.subtract(amount);
    this.moves.push({ kind: 'take', animalId, amount: amount.halalas });
    return Promise.resolve();
  }

  giveBack(_userId: string, animalId: string, amount: Money): Promise<void> {
    if (this.has('give_back', animalId)) return Promise.resolve();
    this.balance = this.balance.add(amount);
    this.moves.push({ kind: 'give_back', animalId, amount: amount.halalas });
    return Promise.resolve();
  }

  private has(kind: 'take' | 'give_back', animalId: string): boolean {
    return this.moves.some((m) => m.kind === kind && m.animalId === animalId);
  }
}
