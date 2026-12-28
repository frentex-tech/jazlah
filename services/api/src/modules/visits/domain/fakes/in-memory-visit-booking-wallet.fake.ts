import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { VisitBookingWallet } from '../ports/visit-booking-wallet.port';

/** VisitBookingWallet in memory, for unit tests: one balance per customer, movements keyed by booking. */
export class InMemoryVisitBookingWallet implements VisitBookingWallet {
  enabled = true;
  readonly balances = new Map<string, number>();
  movements: {
    kind: 'visit_payment' | 'visit_refund';
    bookingId: string;
    halalas: number;
  }[] = [];

  isEnabled(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }

  take(userId: string, bookingId: string, halalas: number): Promise<void> {
    const balance = this.balances.get(userId) ?? 0;
    if (balance < halalas)
      return Promise.reject(new AppError(ErrorCode.WALLET_INSUFFICIENT));
    this.balances.set(userId, balance - halalas);
    this.movements = [
      ...this.movements,
      { kind: 'visit_payment', bookingId, halalas },
    ];
    return Promise.resolve();
  }

  giveBack(userId: string, bookingId: string, halalas: number): Promise<void> {
    if (
      this.movements.some(
        (m) => m.kind === 'visit_refund' && m.bookingId === bookingId,
      )
    )
      return Promise.resolve();
    this.balances.set(userId, (this.balances.get(userId) ?? 0) + halalas);
    this.movements = [
      ...this.movements,
      { kind: 'visit_refund', bookingId, halalas },
    ];
    return Promise.resolve();
  }
}
