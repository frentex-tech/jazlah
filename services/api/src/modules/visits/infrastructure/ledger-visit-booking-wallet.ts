import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { FeatureFlagsService } from '@modules/settings';
import { RecordWalletMovementUseCase } from '@modules/wallet';
import type { VisitBookingWallet } from '../domain/ports/visit-booking-wallet.port';

/** `VisitBookingWallet` on the wallet ledger: one `visit_payment` and at most one `visit_refund` per booking. */
@Injectable()
export class LedgerVisitBookingWallet implements VisitBookingWallet {
  constructor(
    private readonly record: RecordWalletMovementUseCase,
    private readonly features: FeatureFlagsService,
  ) {}

  isEnabled(): Promise<boolean> {
    return this.features.isEnabled('wallet');
  }

  async take(
    userId: string,
    bookingId: string,
    halalas: number,
  ): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'visit_payment',
      amount: Money.zero().subtract(Money.of(halalas)),
      referenceType: 'visit_payment',
      referenceId: bookingId,
      orderId: null,
      actorId: null,
      note: null,
    });
  }

  async giveBack(
    userId: string,
    bookingId: string,
    halalas: number,
  ): Promise<void> {
    await this.record.execute({
      userId,
      kind: 'visit_refund',
      amount: Money.of(halalas),
      referenceType: 'visit_refund',
      referenceId: bookingId,
      orderId: null,
      actorId: null,
      note: null,
    });
  }
}
