import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import {
  ANIMAL_PAYMENT_STATUS,
  PAYMENT_REPOSITORY,
  type AnimalPaymentStatus,
  type PaymentAttempt,
  type PaymentRepository,
} from '@modules/payments';
import {
  ANIMAL_DEPOSIT_WALLET,
  type AnimalDepositWallet,
} from '../domain/ports/animal-deposit-wallet.port';
import {
  ANIMAL_NOTICES,
  type AnimalNotices,
} from '../domain/ports/animal-notices.port';
import {
  RESERVED_ANIMALS,
  type ReservedAnimalRepository,
} from '../domain/ports/reserved-animal-repository.port';
import { ReservedAnimalStateMachine } from '../domain/reserved-animal.state-machine';
import type { AnimalDepositPaymentResult } from './animal-deposit-payment-result.type';
import type { AnimalDepositPaymentView } from './animal-deposit-payment-view.type';
import { animalDepositReturnUrl } from './animal-deposit-return-url';
import { cancelOpenAnimalDepositPayments } from './cancel-open-animal-deposit-payments';
import type { PayAnimalDepositCommand } from './pay-animal-deposit-command.type';

const OPERATION = 'animal-deposit-pay';

/**
 * The customer pays an animal's deposit (animals.md §4.2), in one transaction keyed by the
 * customer and `Idempotency-Key` (a repeat answers the same attempt and reopens its page;
 * another body is IDEMPOTENCY_KEY_REUSED; a refusal keeps nothing), under the animal's lock:
 * - `wallet`: FEATURE_DISABLED (`details.feature = wallet`) while the flag is off; the whole
 *   deposit is taken (WALLET_INSUFFICIENT, no split) and the animal is `deposit_paid` at once
 *   (`animal_deposit_paid` notice), with no payment record.
 * - `mada`/`card`: PAYMENT_METHOD_NOT_AVAILABLE while no provider takes online payments; a
 *   payment of the deposit is made for the animal and, after the commit, its hosted page.
 * - NOT_FOUND for another customer's animal; ANIMAL_STATUS_CONFLICT unless `reserved`;
 *   ANIMAL_DEPOSIT_EXPIRED once `depositDueAt` passed (the job cancels it).
 * - C9: an attempt still `initiated` is first settled with its provider (outside the
 *   transaction: a capture it reports pays the animal, and the new attempt is refused as
 *   ANIMAL_STATUS_CONFLICT), then cancelled; a capture of it landing later is refunded whole.
 */
@Injectable()
export class PayAnimalDepositUseCase {
  constructor(
    @Inject(RESERVED_ANIMALS)
    private readonly animals: Pick<
      ReservedAnimalRepository,
      'findForUser' | 'lockForWrite' | 'save'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      | 'create'
      | 'find'
      | 'listOfReservedAnimal'
      | 'lockForWrite'
      | 'move'
      | 'storeIntent'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<
      PaymentProviderService,
      'activeProvider' | 'forProvider'
    >,
    @Inject(ANIMAL_PAYMENT_STATUS)
    private readonly applyStatus: AnimalPaymentStatus,
    @Inject(ANIMAL_DEPOSIT_WALLET) private readonly wallet: AnimalDepositWallet,
    @Inject(ANIMAL_NOTICES) private readonly notices: AnimalNotices,
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce' | 'stored'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: PayAnimalDepositCommand,
  ): Promise<AnimalDepositPaymentResult> {
    const provider = this.providers.activeProvider;
    const byWallet = command.method === 'wallet';
    if (byWallet && !(await this.wallet.isEnabled())) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: 'wallet' },
      });
    }
    const online =
      command.method !== 'wallet' && provider !== undefined
        ? ({ provider, method: command.method } as const)
        : null;
    if (!byWallet && online === null) {
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: command.method },
      });
    }
    const key = `${command.userId}:${command.idempotencyKey}`;
    const fingerprint = hashRequestBody({
      ...command,
      idempotencyKey: undefined,
    });
    if ((await this.idempotency.stored(OPERATION, key, fingerprint)) === null) {
      await this.settleOpen(command);
    }
    const { animalId, paymentId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        key,
        async () => {
          const now = this.clock.now();
          const animal = await this.animals.lockForWrite(command.animalId);
          if (animal === null || animal.userId !== command.userId) {
            throw new AppError(ErrorCode.NOT_FOUND);
          }
          if (animal.status !== 'reserved') {
            throw new AppError(ErrorCode.ANIMAL_STATUS_CONFLICT, {
              details: { status: animal.status },
            });
          }
          if (
            animal.depositDueAt !== null &&
            now.getTime() >= animal.depositDueAt.getTime()
          ) {
            throw new AppError(ErrorCode.ANIMAL_DEPOSIT_EXPIRED);
          }
          await cancelOpenAnimalDepositPayments(this.payments, animal.id);
          if (online === null) {
            await this.wallet.take(animal.userId, animal.id, animal.deposit);
            const paid = await this.animals.save(
              ReservedAnimalStateMachine.depositCaptured(animal, 'wallet', now),
            );
            await this.notices.depositPaid(paid);
            return { animalId: animal.id, paymentId: null };
          }
          const webLocale =
            command.channel === 'web' ? (command.locale ?? 'ar') : undefined;
          const payment = await this.payments.create(
            {
              orderId: null,
              reservedAnimalId: animal.id,
              ...online,
              ...(webLocale === undefined ? {} : { webLocale }),
              amount: animal.deposit,
              createdAt: now,
            },
            command.idempotencyKey,
          );
          return { animalId: animal.id, paymentId: payment.id };
        },
        fingerprint,
      ),
    );
    if (paymentId === null) return { animalId, payment: null };
    const attempt = await this.payments.find(paymentId);
    if (attempt === null) throw new AppError(ErrorCode.NOT_FOUND);
    return {
      animalId,
      payment: {
        attempt,
        nextAction: await this.openSession(attempt, command.locale),
      },
    };
  }

  /** Applies what the provider says of each open attempt; one it can't be asked about stays open (cancelled next). */
  private async settleOpen(command: PayAnimalDepositCommand): Promise<void> {
    const animal = await this.animals.findForUser(
      command.animalId,
      command.userId,
    );
    if (animal?.status !== 'reserved') return;
    for (const attempt of await this.payments.listOfReservedAnimal(animal.id)) {
      if (attempt.status !== 'initiated') continue;
      const status = await this.statusOf(attempt);
      if (status !== null && status.status !== 'initiated') {
        await this.applyStatus.execute(attempt, status);
      }
    }
  }

  private async statusOf(attempt: PaymentAttempt) {
    try {
      return await this.providers
        .forProvider(attempt.provider)
        .getStatus({ merchantReferenceId: attempt.id });
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      )
        return null;
      throw error;
    }
  }

  /**
   * The provider's hosted page, as charity opens its own: asked of the provider by our
   * payment id first (a retry reuses its page), then kept on the payment under the
   * animal's lock while it is `reserved` and not past due. Null when the payment is not
   * pending, no public base URL is configured, or the provider is unavailable (the
   * customer retries). Return URL `/v1/webhooks/payments/<provider>/return/animal/<id>`:
   * the app watches for it and reads the animal again.
   */
  private async openSession(
    payment: PaymentAttempt,
    lang: Language,
  ): Promise<AnimalDepositPaymentView['nextAction']> {
    const base = this.config.publicBaseUrl;
    const animalId = payment.reservedAnimalId;
    if (
      payment.status !== 'initiated' ||
      base === undefined ||
      animalId === undefined
    )
      return null;
    const returnUrl = animalDepositReturnUrl(payment, animalId, base);
    const intent =
      payment.redirectUrl === null
        ? await this.openIntent(payment, lang, returnUrl, base)
        : null;
    return this.transactions.run(async () => {
      const animal = await this.animals.lockForWrite(animalId);
      if (
        animal?.status !== 'reserved' ||
        (animal.depositDueAt !== null &&
          animal.depositDueAt.getTime() <= this.clock.now().getTime())
      )
        return null;
      const current = await this.payments.lockForWrite(payment.id);
      if (current?.status !== 'initiated') return null;
      const redirectUrl = current.redirectUrl ?? intent?.redirectUrl ?? null;
      if (redirectUrl === null) return null;
      if (current.redirectUrl === null && intent !== null) {
        await this.payments.storeIntent(
          payment.id,
          intent.providerRef,
          redirectUrl,
        );
      }
      return { type: 'redirect' as const, redirectUrl, returnUrl };
    });
  }

  private async openIntent(
    payment: PaymentAttempt,
    lang: Language,
    returnUrl: string,
    base: string,
  ): Promise<Readonly<{ providerRef: string; redirectUrl: string }> | null> {
    const provider = this.providers.forProvider(payment.provider);
    try {
      const existing = await provider.getStatus({
        merchantReferenceId: payment.id,
      });
      if (existing !== null) {
        return existing.amount.equals(payment.amount) &&
          existing.status === 'initiated' &&
          existing.redirectUrl !== null
          ? {
              providerRef: existing.providerRef,
              redirectUrl: existing.redirectUrl,
            }
          : null;
      }
      return await provider.createIntent({
        paymentId: payment.id,
        amount: payment.amount,
        returnUrl,
        callbackUrl: new URL(`/v1/webhooks/payments/${payment.provider}`, base)
          .href,
        lang,
      });
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      )
        return null;
      throw error;
    }
  }
}
