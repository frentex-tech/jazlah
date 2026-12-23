import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { chooseOccasionCodBalance } from '../domain/choose-occasion-cod-balance';
import { isCodBalanceAllowed } from '../domain/is-cod-balance-allowed';
import { isOccasionOrderCancellable } from '../domain/is-occasion-order-cancellable';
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
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';
import { loadOccasionView } from './load-occasion-view';
import type { OccasionView } from './occasion-view.type';

/**
 * The customer pays the balance in cash (contract §5.1, `choose_cod_balance`): from
 * `deposit_paid` only (else OCCASION_ACTION_NOT_ALLOWED), while cash on delivery is
 * offered for occasions up to its cap (else PAYMENT_METHOD_NOT_AVAILABLE,
 * `details.method: cod`). Under the order's then the request's lock: the order's cash
 * part becomes the balance (`setCashPart`), the request `scheduled` with `balanceMethod:
 * cod` and a `balance_cod` row. NOT_FOUND for none or another customer's.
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
  ) {}

  async execute(userId: string, requestId: string): Promise<OccasionView> {
    const saved = await this.transactions.run(async () => {
      const now = this.clock.now();
      const found = await this.requests.findForUser(requestId, userId);
      if (found === null) throw new AppError(ErrorCode.NOT_FOUND);
      const order =
        found.orderId === null ? null : await this.orders.lock(found.orderId);
      const locked = await this.requests.lockForWrite(requestId);
      if (locked?.userId !== userId) throw new AppError(ErrorCode.NOT_FOUND);
      const balance =
        locked.quoted === null || locked.depositPct === null
          ? null
          : splitOccasionDeposit(locked.quoted, locked.depositPct).balance;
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
      if (request.orderId === null || balance === null)
        throw new RangeError('A balance in cash has an order');
      await this.desk.setCashPart(request.orderId, balance);
      return this.requests.save(request, [event]);
    });
    return loadOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        orders: this.orders,
        operations: this.operations,
      },
      saved,
      this.clock.now(),
    );
  }
}
