import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import { Money } from '@common/money/money';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PaymentProviderService } from '@integrations/payments';
import { PAYMENT_WINDOW_MS } from '@modules/orders';
import { PAYMENT_REPOSITORY, type PaymentRepository } from '@modules/payments';
import {
  VISIT_BOOKING_WALLET,
  type VisitBookingWallet,
} from '../domain/ports/visit-booking-wallet.port';
import {
  VISIT_BOOKINGS,
  type VisitBookingRepository,
} from '../domain/ports/visit-bookings.port';
import type { CreateVisitBookingCommand } from './create-visit-booking-command.type';
import { FindBookableVisitSlotUseCase } from './find-bookable-visit-slot.use-case';
import { OpenVisitPaymentSessionUseCase } from './open-visit-payment-session.use-case';
import type { VisitBookingDetailView } from './visit-booking-detail-view.type';
import { VisitBookingBooker } from './visit-booking-booker';
import { VisitBookingViews } from './visit-booking-views';
import { visitPaymentMethodOf } from './visit-payment-method-of';

const OPERATION = 'visit-booking';

/**
 * A customer books a visit slot (visits.md §5.2), in one transaction keyed by the
 * customer and `Idempotency-Key`: a repeat answers that booking as it is now; the same
 * key with another body is IDEMPOTENCY_KEY_REUSED; a refusal keeps nothing.
 * - The slot must be bookable now (VISIT_SLOT_NOT_AVAILABLE with its reason), and
 *   `visitors` within `maxVisitorsPerBooking` (VISIT_VISITORS_LIMIT `{max}`).
 * - A fee above 0 needs `method` (VALIDATION_FAILED on `method`): `wallet` takes the
 *   whole fee at once and books; `mada`/`card` holds the seats for PAYMENT_WINDOW_MS
 *   with an online attempt whose page opens after the commit. A free visit books at once.
 * - VISIT_ALREADY_BOOKED `{bookingId}` with an active booking of the slot (D9); the seats
 *   are taken by one conditional update, so the last seats go once (SLOT_FULL
 *   `{date, start, remaining}`). The check runs again once the seat row is locked, so two
 *   submits of the same customer can't both book.
 */
@Injectable()
export class CreateVisitBookingUseCase {
  constructor(
    @Inject(FindBookableVisitSlotUseCase)
    private readonly slots: Pick<FindBookableVisitSlotUseCase, 'execute'>,
    @Inject(VISIT_BOOKINGS)
    private readonly bookings: Pick<
      VisitBookingRepository,
      'findActive' | 'takeSeats' | 'create' | 'find'
    >,
    @Inject(PAYMENT_REPOSITORY)
    private readonly payments: Pick<
      PaymentRepository,
      'create' | 'listOfVisitBooking'
    >,
    @Inject(PaymentProviderService)
    private readonly providers: Pick<PaymentProviderService, 'activeProvider'>,
    @Inject(VISIT_BOOKING_WALLET)
    private readonly wallet: Pick<VisitBookingWallet, 'isEnabled' | 'take'>,
    @Inject(VisitBookingBooker)
    private readonly booker: Pick<VisitBookingBooker, 'book'>,
    @Inject(OpenVisitPaymentSessionUseCase)
    private readonly sessions: Pick<OpenVisitPaymentSessionUseCase, 'execute'>,
    @Inject(VisitBookingViews)
    private readonly views: Pick<VisitBookingViews, 'one'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce' | 'stored'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: CreateVisitBookingCommand,
    lang: Language,
  ): Promise<VisitBookingDetailView> {
    const key = `${command.userId}:${command.idempotencyKey}`;
    const fingerprint = hashRequestBody({
      ...command,
      idempotencyKey: undefined,
    });
    const replay = await this.idempotency.stored<{ bookingId: string }>(
      OPERATION,
      key,
      fingerprint,
    );
    const { bookingId } =
      replay ?? (await this.book(command, key, fingerprint));
    const booking = await this.bookings.find(bookingId);
    if (booking === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (booking.status === 'pending_payment') {
      const [attempt] = await this.payments.listOfVisitBooking(booking.id);
      if (attempt !== undefined) await this.sessions.execute(attempt, lang);
    }
    return this.views.one(booking);
  }

  private async book(
    command: CreateVisitBookingCommand,
    key: string,
    fingerprint: string,
  ): Promise<{ bookingId: string }> {
    const bookable = await this.slots.execute(command);
    const max = bookable.settings.maxVisitorsPerBooking;
    if (command.visitors > max)
      throw new AppError(ErrorCode.VISIT_VISITORS_LIMIT, { details: { max } });
    const fee = bookable.vendor.visitFeeHalalas;
    if (fee > 0 && command.method === undefined)
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'method', constraints: ['isDefined'] }],
      });
    const pay =
      fee > 0 && command.method !== undefined
        ? visitPaymentMethodOf(
            command.method,
            command.method === 'wallet' && (await this.wallet.isEnabled()),
            this.providers.activeProvider,
          )
        : null;
    const { slot } = bookable;
    return this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        key,
        async () => {
          const now = this.clock.now();
          const already = () =>
            this.bookings.findActive(
              command.userId,
              command.vendorId,
              command.date,
              slot.startMinute,
            );
          const refuseIfBooked = (id: string | null) => {
            if (id !== null)
              throw new AppError(ErrorCode.VISIT_ALREADY_BOOKED, {
                details: { bookingId: id },
              });
          };
          refuseIfBooked(await already());
          const full = await this.bookings.takeSeats(
            command.vendorId,
            command.date,
            slot.startMinute,
            command.visitors,
            slot.capacity,
          );
          if (full !== null)
            throw new AppError(ErrorCode.SLOT_FULL, {
              details: {
                date: command.date,
                start: command.start,
                remaining: full.remaining,
              },
            });
          refuseIfBooked(await already());
          const booking = await this.bookings.create({
            userId: command.userId,
            vendorId: command.vendorId,
            date: command.date,
            startMinute: slot.startMinute,
            endMinute: slot.endMinute,
            startsAt: bookable.startsAt,
            endsAt: bookable.endsAt,
            visitors: command.visitors,
            status: 'pending_payment',
            feeHalalas: fee,
            feeCreditAvailable: bookable.vendor.feeCreditAvailable,
            paymentExpiresAt:
              pay?.kind === 'online'
                ? new Date(now.getTime() + PAYMENT_WINDOW_MS)
                : null,
            createdAt: now,
          });
          if (pay === null) {
            await this.booker.book(booking, null, now);
          } else if (pay.kind === 'wallet') {
            await this.wallet.take(command.userId, booking.id, fee);
            await this.booker.book(booking, 'wallet', now);
          } else {
            const webLocale =
              command.channel === 'web' ? (command.locale ?? 'ar') : undefined;
            await this.payments.create(
              {
                orderId: null,
                visitBookingId: booking.id,
                provider: pay.provider,
                method: pay.method,
                ...(webLocale === undefined ? {} : { webLocale }),
                amount: Money.of(fee),
                createdAt: now,
              },
              command.idempotencyKey,
            );
          }
          return { bookingId: booking.id };
        },
        fingerprint,
      ),
    );
  }
}
