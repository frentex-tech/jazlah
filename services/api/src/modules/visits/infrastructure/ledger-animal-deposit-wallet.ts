import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { FeatureFlagsService } from '@modules/settings';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import type { AnimalDepositWallet } from '../domain/ports/animal-deposit-wallet.port';

/** `AnimalDepositWallet` on the wallet ledger: one `animal_deposit_payment` and at most one `animal_deposit_refund` entry per animal. */
@Injectable()
export class LedgerAnimalDepositWallet implements AnimalDepositWallet {
  constructor(
    private readonly record: RecordWalletMovementUseCase,
    private readonly features: FeatureFlagsService,
  ) {}

  isEnabled(): Promise<boolean> {
    return this.features.isEnabled('wallet');
  }

  async take(userId: string, animalId: string, amount: Money): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'animal_deposit_payment',
      amount: Money.zero().subtract(amount),
      referenceType: 'animal_deposit_payment',
      referenceId: animalId,
      orderId: null,
      actorId: null,
      note: null,
    });
  }

  async giveBack(
    userId: string,
    animalId: string,
    amount: Money,
  ): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'animal_deposit_refund',
      amount,
      referenceType: 'animal_deposit_refund',
      referenceId: animalId,
      orderId: null,
      actorId: null,
      note: null,
    });
  }
}
