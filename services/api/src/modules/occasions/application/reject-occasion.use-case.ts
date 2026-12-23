import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { OCCASION_AUDIT_ACTIONS } from '../domain/occasion-audit-actions.constants';
import {
  OCCASION_ACTOR_NAMES,
  type OccasionActorNames,
} from '../domain/ports/occasion-actor-names.port';
import {
  OCCASION_CUSTOMERS,
  type OccasionCustomers,
} from '../domain/ports/occasion-customers.port';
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

/**
 * An admin rejects a request with no order (contract §5.2): → `cancelled`, `cancelledBy:
 * admin`, with the reason; OCCASION_ACTION_NOT_ALLOWED from another status, NOT_FOUND for
 * none. Under the request's lock, audited (`occasions.request.rejected`), and the customer
 * gets `occasion_rejected` with the reason (outbox), in one transaction.
 */
@Injectable()
export class RejectOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForWrite' | 'save'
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
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    adminId: string,
    id: string,
    reason: string,
  ): Promise<AdminOccasionView> {
    const now = this.clock.now();
    const saved = await this.transactions.run(async () => {
      const locked = await this.requests.lockForWrite(id);
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      const { request, event } = rejectOccasionRequest(
        locked,
        reason,
        adminId,
        now,
      );
      const stored = await this.requests.save(request, [event]);
      const number = formatOccasionNumber(stored.number);
      await this.outbox.write(
        `occasion-rejected:${id}`,
        'notifications.transactional',
        {
          userId: stored.userId,
          occasionRequestId: id,
          kind: 'occasion_rejected',
          number,
          reason,
        },
      );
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
        customers: this.customers,
      },
      saved,
      now,
    );
  }
}
