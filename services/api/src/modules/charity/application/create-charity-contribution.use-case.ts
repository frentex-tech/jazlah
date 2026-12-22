import { hashRequestBody } from '@common/crypto/hash-request-body';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import type { Language } from '@common/i18n/language.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import { assertSharesAvailable } from '../domain/assert-shares-available';
import { CHARITY_HOLD_MS } from '../domain/charity-hold.constants';
import {
  CHARITY_BONUS_POINTS,
  type CharityBonusPoints,
} from '../domain/ports/charity-bonus-points.port';
import {
  CHARITY_CONTRIBUTIONS,
  type CharityContributionRepository,
} from '../domain/ports/charity-contribution.repository.port';
import {
  CHARITY_SACRIFICES,
  type CharitySacrificeRepository,
} from '../domain/ports/charity-sacrifice.repository.port';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';
import {
  CHARITY_WALLET,
  type CharityWallet,
} from '../domain/ports/charity-wallet.port';
import { cancelOpenCharityPayment } from './cancel-open-charity-payment';
import { closeSacrificeIfFull } from './close-sacrifice-if-full';
import type { CharityContributionView } from './charity-contribution-view.type';
import type { CharityPaymentView } from './charity-payment-view.type';
import type { CreateCharityContributionCommand } from './create-charity-contribution-command.type';
import { OpenCharityPaymentSessionUseCase } from './open-charity-payment-session.use-case';

const OPERATION = 'charity-contribution';

/**
 * A customer buys shares and pays online or from the wallet (FR-CHR-01), in one
 * transaction keyed by the customer and `Idempotency-Key` (a repeat answers the first
 * contribution; a refusal keeps nothing):
 * - PAYMENT_METHOD_NOT_AVAILABLE unless the method is mada or card with an active
 *   provider, or `wallet` with the `wallet` flag on; VALIDATION_FAILED on `shares` above `maxSharesPerContribution`, and on
 *   `onBehalfOf` (`emptyWithSelf`) when it names someone with the `self` intention.
 * - Under the sacrifice's row lock: NOT_FOUND for an unknown sacrifice;
 *   CHARITY_SHARES_UNAVAILABLE (`details.remainingShares`) unless it is open with that
 *   many shares neither paid nor held. Two buyers of the last shares queue on the lock,
 *   so the second sees them taken: the last shares are never sold twice.
 * - First, the customer's earlier unpaid contributions let go of their shares: one hold
 *   per customer (QA M-4).
 * - The contribution holds its shares for `CHARITY_HOLD_MS`; its payment attempt is
 *   created for shares x price. After the commit, the provider's page is opened.
 * - `wallet` pays shares x price in full in the same transaction (WALLET_INSUFFICIENT
 *   beyond the balance: no split, no overdraft): the contribution is paid at once, with
 *   no hold and no payment attempt, earns the bonus and may fill the batch, as a
 *   captured card payment does.
 */
@Injectable()
export class CreateCharityContributionUseCase {
  constructor(
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: CharitySacrificeRepository,
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: CharityContributionRepository,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: CharitySettingsRepository,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'create' | 'latestOfCharityContribution' | 'lockForWrite' | 'move'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(OpenCharityPaymentSessionUseCase)
    private readonly sessions: Pick<
      OpenCharityPaymentSessionUseCase,
      'execute'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CHARITY_WALLET) private readonly wallet: CharityWallet,
    @Inject(CHARITY_BONUS_POINTS) private readonly bonus: CharityBonusPoints,
  ) {}

  async execute(
    command: CreateCharityContributionCommand,
    lang: Language,
  ): Promise<CharityContributionView & { payment: CharityPaymentView | null }> {
    const provider = this.providers.activeProvider;
    const method = command.paymentMethod;
    const byWallet = method === 'wallet' && (await this.wallet.isEnabled());
    const online =
      provider !== undefined && (method === 'mada' || method === 'card')
        ? ({ provider, method } as const)
        : null;
    const webLocale: Language | undefined =
      command.channel === 'web' && online !== null
        ? (command.locale ?? 'ar')
        : undefined;
    if (!byWallet && online === null) {
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method },
      });
    }
    if (command.intention === 'self' && command.onBehalfOf !== null) {
      const details: FieldError[] = [
        { field: 'onBehalfOf', constraints: ['emptyWithSelf'] },
      ];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    const { maxSharesPerContribution } = await this.settings.get();
    if (command.shares > maxSharesPerContribution) {
      const details: FieldError[] = [{ field: 'shares', constraints: ['max'] }];
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details });
    }
    const { contributionId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${command.idempotencyKey}`,
        async () => {
          const now = this.clock.now();
          await this.releaseHolds(command.userId, now);
          const sacrifice = await this.sacrifices.lockSacrifice(
            command.sacrificeId,
            now,
          );
          if (sacrifice === null) throw new AppError(ErrorCode.NOT_FOUND);
          assertSharesAvailable(sacrifice, command.shares);
          const amount = sacrifice.pricePerShare.multiply(command.shares);
          const contribution = await this.contributions.createContribution({
            userId: command.userId,
            sacrificeId: sacrifice.id,
            shares: command.shares,
            amount,
            intention: command.intention,
            onBehalfOf: command.onBehalfOf,
            createdAt: now,
            expiresAt: new Date(now.getTime() + CHARITY_HOLD_MS),
            idempotencyKey: command.idempotencyKey,
          });
          if (byWallet) {
            await this.wallet.take(command.userId, contribution.id, amount);
            await this.contributions.markPaid(contribution.id, now);
            await this.bonus.award(command.userId, contribution.id);
            await closeSacrificeIfFull(
              this.sacrifices,
              this.settings,
              sacrifice,
              command.shares,
            );
          } else if (online !== null) {
            await this.payments.create(
              {
                orderId: null,
                charityContributionId: contribution.id,
                ...online,
                ...(webLocale ? { webLocale } : {}),
                amount,
                createdAt: now,
              },
              command.idempotencyKey,
            );
          }
          return { contributionId: contribution.id };
        },
        hashRequestBody({ ...command, idempotencyKey: undefined }),
      ),
    );
    const now = this.clock.now();
    const contribution =
      await this.contributions.findContribution(contributionId);
    const sacrifice =
      contribution === null
        ? null
        : await this.sacrifices.findSacrifice(contribution.sacrificeId, now);
    if (contribution === null || sacrifice === null)
      throw new AppError(ErrorCode.NOT_FOUND);
    const attempt =
      await this.payments.latestOfCharityContribution(contributionId);
    return {
      contribution,
      sacrifice,
      maxSharesPerContribution,
      payment:
        attempt === null
          ? null
          : {
              attempt,
              nextAction:
                contribution.status === 'pending_payment'
                  ? await this.sessions.execute(attempt, lang, webLocale)
                  : null,
            },
    };
  }

  /**
   * Lets go of the customer's earlier unpaid contributions (QA M-4: one hold per
   * customer), each under its sacrifice's then its own lock, as expiry does: its payment
   * attempt cancelled, its shares back. A capture arriving later is applied as for an
   * expired hold.
   */
  private async releaseHolds(userId: string, now: Date): Promise<void> {
    for (const held of await this.contributions.heldOfUser(userId, now)) {
      await this.sacrifices.lockSacrifice(held.sacrificeId, now);
      const locked = await this.contributions.lockContribution(held.id);
      if (locked?.status !== 'pending_payment') continue;
      await cancelOpenCharityPayment(this.payments, held.id);
      await this.contributions.markFailed(held.id);
    }
  }
}
