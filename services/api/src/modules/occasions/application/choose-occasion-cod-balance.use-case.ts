import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { PAYMENT_ATTEMPT_WINDOW_MS } from '@modules/orders';
import { chooseOccasionCodBalance } from '../domain/choose-occasion-cod-balance';
import { isCodBalanceAllowed } from '../domain/is-cod-balance-allowed';
import { isOccasionOrderCancellable } from '../domain/is-occasion-order-cancellable';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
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
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_REQUESTS,
  type OccasionRequestRepository,
} from '../domain/ports/occasion-request.repository.port';
import {
  OCCASION_PAYMENTS,
  type OccasionPayments,
} from '../domain/ports/occasion-payments.port';
import { occasionDueAmounts } from '../domain/occasion-due-amounts';
import { occasionPrepaid } from '../domain/occasion-prepaid';
import { clearOccasionAttempts } from './clear-occasion-attempts';
import { loadOccasionView } from './load-occasion-view';
import { lockRequestAndOrder } from './lock-request-and-order';
import type { OccasionView } from './occasion-view.type';
import { settleOccasionAttempts } from './settle-occasion-attempts';

/**
 * The customer pays the balance in cash (contract §5.1, `choose_cod_balance`): from
 * `deposit_paid` only (else OCCASION_ACTION_NOT_ALLOWED), while cash on delivery is
 * offered for occasions up to its cap (else PAYMENT_METHOD_NOT_AVAILABLE,
 * `details.method: cod`). Under the order's then the request's lock: the order's cash
 * part becomes the balance (`setCashPart`), the request `scheduled` with `balanceMethod:
 * cod` and a `balance_cod` row. NOT_FOUND for none or another customer's. An `initiated`
 * balance attempt is settled with its provider first, then is PAYMENT_IN_PROGRESS
 * (`details.paymentId`) under 10 minutes old, cancelled when older (a capture of it after
 * is late: the cash part already covers the order, so it is refunded whole).
 */
@Injectable()
export class ChooseOccasionCodBalanceUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'findForUser' | 'lockForWrite' | 'save'
    >,
    @Inject(OCCASION_ORDERS) private readonly orders: OccasionOrders,
    @Inject(OCCASION_ORDER_DESK)
    private readonly desk: Pick<OccasionOrderDesk, 'setCashPart'>,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_PAYMENTS)
    private readonly payments: Pick<OccasionPayments, 'settle' | 'cancelStale'>,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
  ) {}

  async execute(userId: string, requestId: string): Promise<OccasionView> {
    const before = await this.requests.findForUser(requestId, userId);
    const checked = await settleOccasionAttempts(
      { orders: this.orders, payments: this.payments },
      before?.orderId ?? null,
      ['balance'],
    );
    const saved = await this.transactions.run(async () => {
      const now = this.clock.now();
      const found = await this.requests.findForUser(requestId, userId);
      const held =
        found === null
          ? null
          : await lockRequestAndOrder(
              { requests: this.requests, orders: this.orders },
              found,
            );
      if (held === null) throw new AppError(ErrorCode.NOT_FOUND);
      const { request: locked, order } = held;
      // The cash collected is the balance still due: a linked animal's prepaid amount past the deposit comes off it (animals.md §4.4).
      const balance =
        locked.quoted === null || locked.depositPct === null
          ? null
          : occasionDueAmounts(
              locked.quoted,
              locked.depositPct,
              occasionPrepaid(
                await this.linkedAnimals.findForRequest(locked.id),
              ),
            ).balanceDue;
      const codBalance =
        balance !== null &&
        isCodBalanceAllowed(await this.operations.current(), balance);
      if (
        locked.status === 'deposit_paid' &&
        locked.orderId !== null &&
        !codBalance
      )
        throw new AppError(ErrorCode.PAYMENT_METHOD_NOT_AVAILABLE, {
          details: { method: 'cod' },
        });
      const { request, event } = chooseOccasionCodBalance(locked, now, {
        orderCancellable: isOccasionOrderCancellable(order),
        codBalance,
      });
      if (order !== null)
        await clearOccasionAttempts(
          this.payments,
          order,
          ['balance'],
          checked,
          now,
          PAYMENT_ATTEMPT_WINDOW_MS,
          null,
        );
      if (request.orderId === null || balance === null)
        throw new RangeError('A balance in cash has an order');
      await this.desk.setCashPart(request.orderId, balance);
      return this.requests.save(request, [event]);
    });
    return loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
        orders: this.orders,
        operations: this.operations,
      },
      saved,
      this.clock.now(),
    );
  }
}
