import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { FeatureFlagsService } from '@modules/settings';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import type { CharityWallet } from '../domain/ports/charity-wallet.port';

/** `CharityWallet` on the wallet ledger: one `charity_payment` entry per contribution. */
@Injectable()
export class LedgerCharityWallet implements CharityWallet {
  constructor(
    private readonly record: RecordWalletMovementUseCase,
    private readonly features: FeatureFlagsService,
  ) {}

  isEnabled(): Promise<boolean> {
    return this.features.isEnabled('wallet');
  }

  async take(
    userId: string,
    contributionId: string,
    amount: Money,
  ): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'charity_payment',
      amount: Money.zero().subtract(amount),
      referenceType: 'charity_payment',
      referenceId: contributionId,
      orderId: null,
      actorId: null,
      note: null,
    });
  }
}
