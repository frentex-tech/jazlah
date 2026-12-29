import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { OCCASION_AUDIT_ACTIONS } from '../domain/occasion-audit-actions.constants';
import {
  OCCASION_ANIMAL_RELEASE,
  type OccasionAnimalRelease,
} from '../domain/ports/occasion-animal-release.port';
import {
  OCCASION_LINKED_ANIMALS,
  type OccasionLinkedAnimals,
} from '../domain/ports/occasion-linked-animals.port';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
import {
  OCCASION_CUSTOMERS,
  type OccasionCustomers,
} from '../domain/ports/occasion-customers.port';
import {
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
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
import { rejectOccasionRequest } from '../domain/reject-occasion-request';
import type { AdminOccasionView } from './admin-occasion-view.type';
import { loadAdminOccasionView } from './load-admin-occasion-view';
import { lockRequestAndOrder } from './lock-request-and-order';

/**
 * An admin rejects an unpaid request (contract §3, §5.2): → `cancelled`, `cancelledBy:
 * admin`, with the reason; OCCASION_ACTION_NOT_ALLOWED from another status, NOT_FOUND for
 * none. An order waiting for its first payment is cancelled with it (`cancelUnpaid`; the
 * order-events job gives its carcasses back); an expired request's order already was.
 * Under the order's lock, then the request's, audited (`occasions.request.rejected`), and the customer
 * gets `occasion_rejected` with the reason (`OccasionNotices`), in one transaction.
 */
@Injectable()
export class RejectOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'findForAdmin' | 'lockForWrite' | 'save'
    >,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(OCCASION_ACTOR_NAMES) private readonly names: OccasionActorNames,
    @Inject(OCCASION_CUSTOMERS)
    private readonly customers: Pick<OccasionCustomers, 'contactsOf'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_ORDERS) private readonly orders: OccasionOrders,
    @Inject(OCCASION_ORDER_DESK)
    private readonly desk: Pick<OccasionOrderDesk, 'cancelUnpaid'>,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
    @Inject(OCCASION_ANIMAL_RELEASE)
    private readonly release: OccasionAnimalRelease,
  ) {}

  async execute(
    adminId: string,
    id: string,
    reason: string,
  ): Promise<AdminOccasionView> {
    const now = this.clock.now();
    const saved = await this.transactions.run(async () => {
      const found = await this.requests.findForAdmin(id);
      const held =
        found === null
          ? null
          : await lockRequestAndOrder(
              { requests: this.requests, orders: this.orders },
              found,
            );
      if (held === null) throw new AppError(ErrorCode.NOT_FOUND);
      const { request: locked, order } = held;
      const { request, event } = rejectOccasionRequest(
        locked,
        reason,
        adminId,
        now,
      );
      if (order?.status === 'pending_payment')
        await this.desk.cancelUnpaid(order.id);
      const stored = await this.requests.save(request, [event]);
      await this.release.release(stored.id);
      const number = formatOccasionNumber(stored.number);
      await this.notices.rejected(stored, reason);
      await this.audit.write({
        actorId: adminId,
        action: OCCASION_AUDIT_ACTIONS.requestRejected,
        entity: 'occasion_request',
        entityId: id,
        entityLabel: number,
        metadata: { from: locked.status, reason },
      });
      return stored;
    });
    return loadAdminOccasionView(
      {
        pickupPoints: this.pickupPoints,
        names: this.names,
        linkedAnimals: this.linkedAnimals,
        customers: this.customers,
        orders: this.orders,
        operations: this.operations,
      },
      saved,
      now,
    );
  }
}
