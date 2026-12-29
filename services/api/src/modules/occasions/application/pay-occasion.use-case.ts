import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_ATTEMPT_WINDOW_MS } from '@modules/orders';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { assertOccasionAction } from '../domain/occasion-request.state-machine';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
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
import { occasionDueAmounts } from '../domain/occasion-due-amounts';
import { occasionPrepaid } from '../domain/occasion-prepaid';
import { clearOccasionAttempts } from './clear-occasion-attempts';
import { loadOccasionView } from './load-occasion-view';
import { lockRequestAndOrder } from './lock-request-and-order';
import type { OccasionPaymentView } from './occasion-payment-view.type';
import type { PayOccasionCommand } from './pay-occasion-command.type';
import { settleOccasionAttempts } from './settle-occasion-attempts';

const OPERATION = 'occasion-pay';
/** The parts whose attempts stand in the way of a new one: the first payment is the deposit or the full price, never both. */
const RIVALS = {
  deposit: ['deposit', 'full'],
  full: ['deposit', 'full'],
  balance: ['balance'],
} as const;
const ACTION = {
  deposit: 'pay_deposit',
  full: 'pay_full',
  balance: 'pay_balance',
} as const;

/**
 * The customer pays a part (contract §5.1, §6.1), in one transaction keyed by the
 * customer and `Idempotency-Key` (a repeat with the same body answers the same payment,
 * asking the provider nothing before it and reading the page kept on the payment (OCC-50);
 * another body is IDEMPOTENCY_KEY_REUSED; a refusal keeps nothing). Locks are taken order,
 * request, payment, as the payment capture takes them (`lockRequestAndOrder`).
 *
 * - PAYMENT_METHOD_NOT_AVAILABLE while no provider takes online payments.
 * - The part must be payable now (`pay_deposit`/`pay_full` from `accepted` before
 *   `quoteExpiresAt`, else OCCASION_QUOTE_EXPIRED; `pay_balance` from `deposit_paid`),
 *   else OCCASION_ACTION_NOT_ALLOWED with `details.action`.
 * - An `initiated` attempt of the part, or of the other first part (deposit vs full), is
 *   first settled with its provider (`settleOccasionAttempts`, before the transaction);
 *   still initiated once the provider answered, it is cancelled whatever its age and the
 *   new one goes ahead (#959: the customer left the page). One the provider could not be
 *   asked about is reused under 10 minutes old for the same part and method, else
 *   PAYMENT_IN_PROGRESS (`details.paymentId`) (`clearOccasionAttempts`). A capture of a
 *   cancelled attempt is late, refunded whole.
 * - An order cancelled meanwhile (the quote ran out while it waited) can't take a payment:
 *   OCCASION_ACTION_NOT_ALLOWED (a second order per request is refused by
 *   `orders_occasion_request_id_key`).
 * - The first payment holds the carcasses on the event day (DAY_FULL, nothing charged), then
 *   makes the order (`OccasionOrderDesk.place`) and links it; a later one reuses the order.
 * - The payment is what is still due of the part (`occasionDueAmounts`): a linked animal's
 *   deposit and credit come off the deposit first, then the balance, and `full` is the
 *   quote less them (animals.md §4.4). A part with nothing due is
 *   OCCASION_ACTION_NOT_ALLOWED (no deposit step: the first payment is `full`).
 *
 * After the commit the provider's page is opened as charity does: asked of the provider
 * by our payment id, then kept on the payment under the order's, the request's and the
 * payment's locks.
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
    private readonly idempotency: Pick<IdempotencyRunner, 'stored' | 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(command: PayOccasionCommand): Promise<OccasionPaymentView> {
    if (!this.payments.isAvailable())
      throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
        details: { method: command.method },
      });
    const { idempotencyKey, ...body } = command;
    const key = `${command.userId}:${idempotencyKey}`;
    const fingerprint = hashRequestBody(body);
    const { paymentId } =
      (await this.idempotency.stored<{ paymentId: string }>(
        OPERATION,
        key,
        fingerprint,
      )) ?? (await this.firstRun(command, key, fingerprint));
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
            const current = await this.requests.findForUser(
              command.requestId,
              command.userId,
            );
            if (current !== null)
              await lockRequestAndOrder(
                { requests: this.requests, orders: this.orders },
                current,
              );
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
        linkedAnimals: this.linkedAnimals,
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

  /** Settles the rival attempts with their provider, then starts or reuses the payment under the key. */
  private async firstRun(
    command: PayOccasionCommand,
    key: string,
    fingerprint: string,
    again = false,
  ): Promise<{ paymentId: string }> {
    const before = await this.requests.findForUser(
      command.requestId,
      command.userId,
    );
    // The read again after a race asks nothing: the rival's attempt was made meanwhile, so it
    // stays unchecked and answers PAYMENT_IN_PROGRESS or is reused, never cancelled (OCC-F3).
    const checked = again
      ? new Set<string>()
      : await settleOccasionAttempts(
          { orders: this.orders, payments: this.payments },
          before?.orderId ?? null,
          RIVALS[command.part],
        );
    try {
      return await this.transactions.run(() =>
        this.idempotency.runOnce(
          OPERATION,
          key,
          () => this.start(command, checked),
          fingerprint,
        ),
      );
    } catch (error) {
      // A rival first payment made the order meanwhile (`lockRequestAndOrder`): read again
      // with that order, so its attempt answers PAYMENT_IN_PROGRESS or is reused (§6.1).
      if (
        !again &&
        before?.orderId === null &&
        error instanceof AppError &&
        error.code === ErrorCode.TRANSACTION_CONFLICT
      )
        return this.firstRun(command, key, fingerprint, true);
      throw error;
    }
  }

  private async start(
    command: PayOccasionCommand,
    checked: ReadonlySet<string>,
  ): Promise<{ paymentId: string }> {
    const now = this.clock.now();
    const found = await this.requests.findForUser(
      command.requestId,
      command.userId,
    );
    const held =
      found === null
        ? null
        : await lockRequestAndOrder(
            { requests: this.requests, orders: this.orders },
            found,
          );
    if (held === null) throw new AppError(ErrorCode.NOT_FOUND);
    const { request: locked, order } = held;
    const action = ACTION[command.part];
    assertOccasionAction(locked, action, 'customer', now);
    if (order?.status === 'cancelled')
      throw new AppError(ErrorCode.OCCASION_ACTION_NOT_ALLOWED, {
        details: { status: locked.status, action },
      });
    if (order !== null) {
      const reused = await clearOccasionAttempts(
        this.payments,
        order,
        RIVALS[command.part],
        checked,
        now,
        PAYMENT_ATTEMPT_WINDOW_MS,
        { part: command.part, method: command.method },
      );
      if (reused !== null) return { paymentId: reused };
    }
    if (locked.quoted === null || locked.depositPct === null)
      throw new RangeError('A payable request is quoted');
    // Read under the request's lock: linking and releasing take it too.
    const animal = await this.linkedAnimals.findForRequest(locked.id);
    const prepaid = occasionPrepaid(animal);
    const due = occasionDueAmounts(locked.quoted, locked.depositPct, prepaid);
    const amount =
      command.part === 'deposit'
        ? due.depositDue
        : command.part === 'balance'
          ? due.balanceDue
          : locked.quoted.subtract(prepaid);
    if (amount.halalas <= 0)
      throw new AppError(ErrorCode.OCCASION_ACTION_NOT_ALLOWED, {
        details: { status: locked.status, action },
      });
    let orderId = locked.orderId;
    if (orderId === null) {
      const { carcassesPerDay } = await this.settings.get();
      const held = await this.bookings.hold(
        locked.eventDate,
        countOccasionCarcasses(locked.lines),
        carcassesPerDay,
      );
      if (!held) throw new AppError(ErrorCode.DAY_FULL);
      orderId = await this.desk.place(locked, command.method, animal);
      await this.requests.save({ ...locked, orderId, updatedAt: now }, []);
    }
    const payment = await this.payments.start({
      orderId,
      part: command.part,
      method: command.method,
      amount,
      webLocale: command.channel === 'web' ? command.locale : null,
      createdAt: now,
      idempotencyKey: command.idempotencyKey,
    });
    return { paymentId: payment.id };
  }
}
