import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { isPaymentUnderWay } from '../domain/is-payment-under-way';
import { OCCASION_ATTEMPT_WINDOW_MS } from '../domain/occasion-attempt-window-ms.constants';
import { assertOccasionAction } from '../domain/occasion-request.state-machine';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
import {
  OCCASION_DAY_BOOKINGS,
  type OccasionDayBookings,
} from '../domain/ports/occasion-day-bookings.port';
import {
  OCCASION_OPERATIONS,
  type OccasionOperationsSource,
} from '../domain/ports/occasion-operations.port';
import {
  OCCASION_ORDER_DESK,
  type OccasionOrderDesk,
} from '../domain/ports/occasion-order-desk.port';
import {
  OCCASION_ORDERS,
  type OccasionOrders,
} from '../domain/ports/occasion-orders.port';
import {
  OCCASION_PAYMENTS,
  type OccasionPayments,
} from '../domain/ports/occasion-payments.port';
import {
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionPaymentView } from './occasion-payment-view.type';
import type { PayOccasionCommand } from './pay-occasion-command.type';

const OPERATION = 'occasion-pay';
const ACTION = {
  deposit: 'pay_deposit',
  full: 'pay_full',
  balance: 'pay_balance',
} as const;

/**
 * The customer pays a part (contract §5.1, §6.1), in one transaction keyed by the
 * customer and `Idempotency-Key` (a repeat with the same body answers the same payment;
 * another body is IDEMPOTENCY_KEY_REUSED; a refusal keeps nothing). The order is locked
 * before the request when there is one, as the payment capture locks them.
 *
 * - PAYMENT_METHOD_NOT_AVAILABLE while no provider takes online payments.
 * - The part must be payable now (`pay_deposit`/`pay_full` from `accepted` before
 *   `quoteExpiresAt`, else OCCASION_QUOTE_EXPIRED; `pay_balance` from `deposit_paid`),
 *   else OCCASION_ACTION_NOT_ALLOWED with `details.action`.
 * - PAYMENT_IN_PROGRESS while an attempt of the part is `initiated` and under 10 minutes old.
 * - The first payment holds the carcasses on the event day (DAY_FULL, nothing charged), then
 *   makes the order (`OccasionOrderDesk.place`) and links it; a later one reuses the order.
 * - The payment is the part's amount (`splitOccasionDeposit`).
 *
 * After the commit the provider's page is opened as charity does: asked of the provider
 * by our payment id, then kept on the payment under the request's lock.
 */
@Injectable()
export class PayOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'findForUser' | 'lockForWrite' | 'save'
    >,
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(OCCASION_DAY_BOOKINGS)
    private readonly bookings: Pick<OccasionDayBookings, 'hold'>,
    @Inject(OCCASION_ORDERS) private readonly orders: OccasionOrders,
    @Inject(OCCASION_ORDER_DESK)
    private readonly desk: Pick<OccasionOrderDesk, 'place'>,
    @Inject(OCCASION_PAYMENTS) private readonly payments: OccasionPayments,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(command: PayOccasionCommand): Promise<OccasionPaymentView> {
    if (!this.payments.isAvailable())
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: command.method },
      });
    const { idempotencyKey, ...body } = command;
    const { paymentId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${command.userId}:${idempotencyKey}`,
        () => this.start(command),
        hashRequestBody(body),
      ),
    );
    const payment = await this.payments.find(paymentId);
    if (payment === null) throw new AppError(ErrorCode.NOT_FOUND);
    const intent =
      payment.status === 'initiated'
        ? await this.payments.openIntent(paymentId, command.locale)
        : null;
    const nextAction =
      intent === null
        ? null
        : await this.transactions.run(async () => {
            await this.requests.lockForWrite(command.requestId);
            return this.payments.keepIntent(paymentId, intent);
          });
    const request = await this.requests.findForUser(
      command.requestId,
      command.userId,
    );
    if (request === null) throw new AppError(ErrorCode.NOT_FOUND);
    const occasion = await loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        orders: this.orders,
        operations: this.operations,
      },
      request,
      this.clock.now(),
    );
    return {
      occasion,
      payment: (await this.payments.find(paymentId)) ?? payment,
      nextAction,
    };
  }

  private async start(
    command: PayOccasionCommand,
  ): Promise<{ paymentId: string }> {
    const now = this.clock.now();
    const found = await this.requests.findForUser(
      command.requestId,
      command.userId,
    );
    if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
    const order =
      found.orderId === null ? null : await this.orders.lock(found.orderId);
    const locked = await this.requests.lockForWrite(command.requestId);
    if (locked?.userId !== command.userId)
      throw new AppError(ErrorCode.NOT_FOUND);
    assertOccasionAction(locked, ACTION[command.part], 'customer', now);
    if (
      order?.payments.some(
        (p) =>
          p.part === command.part &&
          isPaymentUnderWay(p, now, OCCASION_ATTEMPT_WINDOW_MS),
      ) === true
    )
      throw new AppError(ErrorCode.PAYMENT_IN_PROGRESS);
    if (locked.quoted === null || locked.depositPct === null)
      throw new RangeError('A payable request is quoted');
    const split = splitOccasionDeposit(locked.quoted, locked.depositPct);
    let orderId = locked.orderId;
    if (orderId === null) {
      const { carcassesPerDay } = await this.settings.get();
      const held = await this.bookings.hold(
        locked.eventDate,
        countOccasionCarcasses(locked.lines),
        carcassesPerDay,
      );
      if (!held) throw new AppError(ErrorCode.DAY_FULL);
      orderId = await this.desk.place(locked, command.method);
      await this.requests.save({ ...locked, orderId, updatedAt: now }, []);
    }
    const payment = await this.payments.start({
      orderId,
      part: command.part,
      method: command.method,
      amount:
        command.part === 'deposit'
          ? split.deposit
          : command.part === 'balance'
            ? split.balance
            : locked.quoted,
      webLocale: command.channel === 'web' ? command.locale : null,
      createdAt: now,
      idempotencyKey: command.idempotencyKey,
    });
    return { paymentId: payment.id };
  }
}
