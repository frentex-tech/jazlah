import { Money } from '@common/money/money';
import type { ReservedAnimalPayment } from '../reserved-animal-payment.type';
import type { ReservedAnimalPaymentMethods } from '../reserved-animal-payment-methods.type';
import type { ReservedAnimalPaymentViews } from '../ports/reserved-animal-payment-views.port';

/** ReservedAnimalPaymentViews over fixed attempts (unit tests only): `mada` and `card` always, `wallet` from `walletBalance`. */
export class FixedReservedAnimalPaymentViews implements ReservedAnimalPaymentViews {
  readonly latest = new Map<string, ReservedAnimalPayment>();
  walletBalance: Money = Money.zero();

  latestDepositsOf(
    animalIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalPayment>> {
    return Promise.resolve(
      new Map([...this.latest].filter(([id]) => animalIds.includes(id))),
    );
  }

  depositMethodsFor(
    _userId: string,
    deposit: Money,
  ): Promise<ReservedAnimalPaymentMethods> {
    const walletOk = !this.walletBalance.isLessThan(deposit);
    return Promise.resolve({
      items: [
        { method: 'mada', isAvailable: true, reason: null },
        { method: 'card', isAvailable: true, reason: null },
        {
          method: 'wallet',
          isAvailable: walletOk,
          reason: walletOk ? null : 'INSUFFICIENT_BALANCE',
        },
      ],
      walletBalance: this.walletBalance,
      total: deposit,
    });
  }
}
