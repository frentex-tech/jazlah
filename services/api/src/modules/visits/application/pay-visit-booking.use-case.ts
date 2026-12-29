import { Inject, Injectable, Logger } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_ATTEMPT_WINDOW_MS } from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_BOOKING_WALLET,
  type VisitBookingWallet,
} from '../domain/ports/visit-booking-wallet.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { VisitBooking } from '../domain/visit-booking.type';
import { ApplyVisitPaymentStatusUseCase } from './apply-visit-payment-status.use-case';
import { OpenVisitPaymentSessionUseCase } from './open-visit-payment-session.use-case';
import type { PayVisitBookingCommand } from './pay-visit-booking-command.type';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { VisitBookingBooker } from './visit-booking-booker';
import { VisitBookingViews } from './visit-booking-views';
import { visitPaymentMethodOf } from './visit-payment-method-of';

const OPERATION = 'visit-booking-pay';

/**
 * A new payment of a `pending_payment` booking (visits.md §5.2), keyed by the customer,
 * the booking and `Idempotency-Key`; `paymentExpiresAt` does not move. The order retry
 * rule: while an attempt is open, the same method (and return page) answers it again and
 * another method, `wallet` included, is PAYMENT_IN_PROGRESS `{paymentId}`, so a card and
 * the wallet are never both charged. An attempt open for PAYMENT_ATTEMPT_WINDOW_MS is
 * checked with the provider first: a capture books the booking (and `pay` is then not
 * allowed), anything else closes it so a new one can open. `wallet` with no open attempt
 * pays the whole fee and books. VISIT_ACTION_NOT_ALLOWED from any other status or once
 * the hold ended.
 */
@Injectable()
export class PayVisitBookingUseCase {
  private readonly logger = new Logger(PayVisitBookingUseCase.name);

  constructor(
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'find' | 'lockForWrite'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'create' | 'listOfVisitBooking' | 'lockForWrite' | 'move'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<
      PaymentProviderService,
      'activeProvider' | 'forProvider'
    >,
    @Inject(VISIT_BOOKING_WALLET)
    private readonly wallet: Pick<VisitBookingWallet, 'isEnabled' | 'take'>,
    @Inject(ApplyVisitPaymentStatusUseCase)
    private readonly apply: Pick<ApplyVisitPaymentStatusUseCase, 'execute'>,
    @Inject(VisitBookingBooker)
    private readonly booker: Pick<VisitBookingBooker, 'book'>,
    @Inject(OpenVisitPaymentSessionUseCase)
    private readonly sessions: Pick<OpenVisitPaymentSessionUseCase, 'execute'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: PayVisitBookingCommand,
    lang: Language,
  ): Promise<VisitBookingDetailView> {
    const known = await this.bookings.find(command.bookingId);
    if (known === null || known.userId !== command.userId)
      throw new AppError(ErrorCode.NOT_FOUND);
    const stale = await this.staleAttempt(known);
    const pay = visitPaymentMethodOf(
      command.method,
      command.method === 'wallet' && (await this.wallet.isEnabled()),
      this.providers.activeProvider,
    );
    const webLocale =
      pay.kind === 'online' && command.channel === 'web'
        ? (command.locale ?? 'ar')
        : undefined;
    await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${command.bookingId}:${command.idempotencyKey}`,
        async () => {
          const now = this.clock.now();
          const booking = await this.bookings.lockForWrite(command.bookingId);
          if (
            booking === null ||
            booking.status !== 'pending_payment' ||
            booking.paymentExpiresAt === null ||
            booking.paymentExpiresAt <= now
          )
            throw new AppError(ErrorCode.VISIT_ACTION_NOT_ALLOWED, {
              details: {
                status: booking?.status ?? known.status,
                action: 'pay',
              },
            });
          const [latest] = await this.payments.listOfVisitBooking(booking.id);
          if (latest?.status === 'initiated') {
            if (latest.id === stale) {
              const locked = await this.payments.lockForWrite(latest.id);
              if (locked?.status === 'initiated')
                await this.payments.move(locked, 'cancelled');
            } else {
              const same =
                pay.kind === 'online' &&
                latest.method === pay.method &&
                latest.webLocale === webLocale;
              if (!same)
                throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS, {
                  details: { paymentId: latest.id },
                });
              return { bookingId: booking.id };
            }
          }
          if (pay.kind === 'wallet') {
            await this.wallet.take(
              booking.userId,
              booking.id,
              booking.feeHalalas,
            );
            await this.booker.book(booking, 'wallet', now);
          } else {
            await this.payments.create(
              {
                orderId: null,
                visitBookingId: booking.id,
                provider: pay.provider,
                method: pay.method,
                ...(webLocale === undefined ? {} : { webLocale }),
                amount: Money.of(booking.feeHalalas),
                createdAt: new Date(
                  Math.max(
                    now.getTime(),
                    (latest?.createdAt.getTime() ?? 0) + 1,
                  ),
                ),
              },
              command.idempotencyKey,
            );
          }
          return { bookingId: booking.id };
        },
        hashRequestBody({ ...command, idempotencyKey: undefined }),
      ),
    );
    const booking = await this.bookings.find(command.bookingId);
    if (booking === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (booking.status === 'pending_payment') {
      const [attempt] = await this.payments.listOfVisitBooking(booking.id);
      if (attempt !== undefined) await this.sessions.execute(attempt, lang);
    }
    return this.views.one(booking);
  }

  /**
   * The open attempt's id when it is past PAYMENT_ATTEMPT_WINDOW_MS and the provider,
   * asked now, did not capture it (it may be closed for a new one); a status the provider
   * gives is applied first. Null otherwise.
   */
  private async staleAttempt(booking: VisitBooking): Promise<string | null> {
    if (booking.status !== 'pending_payment') return null;
    const [latest] = await this.payments.listOfVisitBooking(booking.id);
    if (
      latest?.status !== 'initiated' ||
      this.clock.now().getTime() - latest.createdAt.getTime() <=
        PAYMENT_ATTEMPT_WINDOW_MS
    )
      return null;
    try {
      const verified = await this.providers
        .forProvider(latest.provider)
        .getStatus(
          latest.providerRef === null
            ? { merchantReferenceId: latest.id }
            : { providerRef: latest.providerRef },
        );
      if (verified !== null) await this.apply.execute(latest, verified);
      return verified?.status === 'captured' ? null : latest.id;
    } catch (error) {
      if (
        error instanceof AppError &&
        error.code === ErrorCode.SERVICE_UNAVAILABLE
      ) {
        this.logger.warn(
          { bookingId: booking.id, paymentId: latest.id },
          'Visit payment status unavailable',
        );
        return null;
      }
      throw error;
    }
  }
}
