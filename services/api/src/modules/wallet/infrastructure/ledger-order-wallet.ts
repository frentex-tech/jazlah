import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FeatureFlagsService } from '@modules/settings';
import type { OrderWallet } from '@modules/orders';
import { RecordWalletMovementUseCase } from '../application/record-wallet-movement.use-case';

/** The kinds of cause an order's wallet moves are recorded under (`wallet_transactions.reference_type`). */
const REFERENCE_TYPES = {
  take: 'order_payment',
  giveBack: 'payment_restored',
} as const;

/** The orders module's `OrderWallet` on this ledger; a take needs the `wallet` flag on. */
@Injectable()
export class LedgerOrderWallet implements OrderWallet {
  constructor(
    private readonly record: RecordWalletMovementUseCase,
    private readonly features: FeatureFlagsService,
  ) {}

  async take(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void> {
    if (!(await this.features.isEnabled('wallet'))) {
      // Off, the wallet holds nothing the customer can spend: as before it existed.
      throw new AppError(ErrorCode.WALLET_INSUFFICIENT, {
        details: { balanceHalalas: 0 },
      });
    }
    await this.record.execute({
      userId,
      kind: 'order_payment',
      amount: Money.zero().subtract(amount),
      referenceType: REFERENCE_TYPES.take,
      referenceId: reference,
      orderId,
      actorId: null,
      note: null,
    });
  }

  async giveBack(
    userId: string,
    orderId: string,
    amount: Money,
    reference: string,
  ): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'payment_restored',
      amount,
      referenceType: REFERENCE_TYPES.giveBack,
      referenceId: reference,
      orderId,
      actorId: null,
      note: null,
    });
  }
}
