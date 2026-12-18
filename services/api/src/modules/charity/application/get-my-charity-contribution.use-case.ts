import { Inject, Injectable, Logger } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import type { CharityContribution } from '../domain/charity-contribution.type';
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
import { ApplyCharityPaymentStatusUseCase } from './apply-charity-payment-status.use-case';
import type { CharityContributionView } from './charity-contribution-view.type';

const STATUS_INTERVAL_MS = 10_000;

/**
 * The customer's contribution, polled after the payment page closes; NOT_FOUND for an
 * unknown id or another customer's. While it waits for its payment, the provider is
 * asked for the status at most every 10 seconds per payment (as orders reconcile), so a
 * late webhook does not leave the app waiting; an unavailable provider is not an error.
 */
@Injectable()
export class GetMyCharityContributionUseCase {
  private readonly logger = new Logger(GetMyCharityContributionUseCase.name);
  private readonly nextCheck = new Map<string, number>();

  constructor(
    @Inject(CHARITY_CONTRIBUTIONS)
    private readonly contributions: Pick<
      CharityContributionRepository,
      'findContribution'
    >,
    @Inject(CHARITY_SACRIFICES)
    private readonly sacrifices: Pick<
      CharitySacrificeRepository,
      'findSacrifice'
    >,
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'latestOfCharityContribution'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'forProvider'>,
    @Inject(ApplyCharityPaymentStatusUseCase)
    private readonly apply: Pick<ApplyCharityPaymentStatusUseCase, 'execute'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, id: string): Promise<CharityContributionView> {
    const found = await this.contributions.findContribution(id);
    if (found?.userId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
    const contribution = await this.reconcile(found);
    const [sacrifice, settings] = await Promise.all([
      this.sacrifices.findSacrifice(contribution.sacrificeId, this.clock.now()),
      this.settings.get(),
    ]);
    if (sacrifice === null) throw new AppError(ErrorCode.NOT_FOUND);
    return {
      contribution,
      sacrifice,
      maxSharesPerContribution: settings.maxSharesPerContribution,
    };
  }

  private async reconcile(
    contribution: CharityContribution,
  ): Promise<CharityContribution> {
    if (contribution.status !== 'pending_payment') return contribution;
    const payment = await this.payments.latestOfCharityContribution(
      contribution.id,
    );
    if (payment?.status !== 'initiated') return contribution;
    const now = this.clock.now().getTime();
    for (const [paymentId, until] of this.nextCheck) {
      if (until > now) break;
      this.nextCheck.delete(paymentId);
    }
    if (this.nextCheck.has(payment.id)) return contribution;
    this.nextCheck.set(payment.id, now + STATUS_INTERVAL_MS);
    try {
      const status = await this.providers
        .forProvider(payment.provider)
        .getStatus(
          payment.providerRef === null
            ? { merchantReferenceId: payment.id }
            : { providerRef: payment.providerRef },
        );
      if (status === null || status.status === 'initiated') return contribution;
      await this.apply.execute(payment, status);
    } catch (error) {
      if (!(
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      ))
        throw error;
      this.logger.warn(
        { contributionId: contribution.id, paymentId: payment.id },
        'Payment status unavailable',
      );
      return contribution;
    }
    return (
      (await this.contributions.findContribution(contribution.id)) ??
      contribution
    );
  }
}
