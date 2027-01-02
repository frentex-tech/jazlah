import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import {
  PAYMENT_REPOSITORY,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import { FeatureFlagsService } from '@modules/settings';
import { GetWalletUseCase } from '@modules/wallet';
import { animalDepositReturnUrl } from '../application/animal-deposit-return-url';
import type { ReservedAnimalPaymentViews } from '../domain/ports/reserved-animal-payment-views.port';
import type { ReservedAnimalPayment } from '../domain/reserved-animal-payment.type';
import type { ReservedAnimalPaymentMethods } from '../domain/reserved-animal-payment-methods.type';

/**
 * `ReservedAnimalPaymentViews` on the payments repository and the wallet (global module,
 * behind the `wallet` flag, as checkout reads it). Reads only: `nextAction` is the page
 * already kept on an `initiated` attempt (no provider call on a read), null otherwise or
 * without a public base URL; return URL as `PayAnimalDepositUseCase` builds it.
 */
@Injectable()
export class PaymentsReservedAnimalPaymentViews implements ReservedAnimalPaymentViews {
  constructor(
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'listOfReservedAnimal' | 'lateRefundOf'
    >,
    @Inject(paymentsConfig.KEY)
    private readonly config: Pick<PaymentsConfig, 'publicBaseUrl'>,
    @Inject(FeatureFlagsService)
    private readonly features: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(GetWalletUseCase)
    private readonly wallets: Pick<GetWalletUseCase, 'execute'>,
  ) {}

  async latestDepositsOf(
    animalIds: readonly string[],
  ): Promise<ReadonlyMap<string, ReservedAnimalPayment>> {
    // shortcut: one read per animal, at most a page (no batch read in payments); add `latestOfReservedAnimals` if pages grow.
    const latest = await Promise.all(
      animalIds.map(async (id) => {
        const attempts = await this.payments.listOfReservedAnimal(id);
        // The kept deposit: never an attempt refunded as a late capture, in any status, even
        // once the kept one is refunded too (P5A-1, P5A2-3, P5A4-2).
        const refunds = await Promise.all(
          attempts.map((a) => this.payments.lateRefundOf(a.id)),
        );
        const kept = attempts.filter(
          (_, i) => refunds[i]?.reason !== 'late_capture',
        );
        const attempt =
          kept.find((a) => a.status === 'captured') ??
          kept.find((a) => a.status === 'refunded') ??
          kept[0];
        return attempt === undefined
          ? null
          : ([id, this.toView(attempt)] as const);
      }),
    );
    return new Map(latest.filter((entry) => entry !== null));
  }

  async depositMethodsFor(
    userId: string,
    deposit: Money,
  ): Promise<ReservedAnimalPaymentMethods> {
    const balance = (await this.features.isEnabled('wallet'))
      ? await this.wallets.execute(userId)
      : null;
    const online = [
      { method: 'mada', isAvailable: true, reason: null },
      { method: 'card', isAvailable: true, reason: null },
    ] as const;
    return {
      items:
        balance === null
          ? online
          : [
              ...online,
              balance.isLessThan(deposit)
                ? {
                    method: 'wallet',
                    isAvailable: false,
                    reason: 'INSUFFICIENT_BALANCE',
                  }
                : { method: 'wallet', isAvailable: true, reason: null },
            ],
      walletBalance: balance ?? Money.zero(),
      total: deposit,
    };
  }

  private toView(attempt: PaymentAttempt): ReservedAnimalPayment {
    const base = this.config.publicBaseUrl;
    return {
      id: attempt.id,
      method: attempt.method,
      status: attempt.status,
      amount: attempt.amount,
      nextAction:
        attempt.status === 'initiated' &&
        attempt.redirectUrl !== null &&
        base !== undefined &&
        attempt.reservedAnimalId !== undefined
          ? {
              type: 'redirect',
              redirectUrl: attempt.redirectUrl,
              returnUrl: animalDepositReturnUrl(
                attempt,
                attempt.reservedAnimalId,
                base,
              ),
            }
          : null,
      createdAt: attempt.createdAt,
    };
  }
}
