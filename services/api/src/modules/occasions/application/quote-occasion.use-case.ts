import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { isQuoteExpired } from '../domain/is-quote-expired';
import type { OccasionAdminQuote } from '../domain/occasion-admin-quote.type';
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
  OCCASION_NOTICES,
  type OccasionNotices,
} from '../domain/ports/occasion-notices.port';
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
import { quoteOccasionRequest } from '../domain/quote-occasion-request';
import type { AdminOccasionView } from './admin-occasion-view.type';
import { loadAdminOccasionView } from './load-admin-occasion-view';

/**
 * An admin prices a request (contract §4.2) from `needs_quote` or `expired`, else
 * QUOTE_NOT_ALLOWED; NOT_FOUND for none. Under the request's lock: a quote that is due to
 * expire is expired first (so it can be quoted again), then quoted, audited
 * (`occasions.request.quoted`) and the customer gets `occasion_quoted` (outbox, keyed by the
 * quote's time so a later quote notifies again), all in one transaction.
 */
@Injectable()
export class QuoteOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForWrite' | 'save' | 'expireIfDue'
    >,
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(OCCASION_NOTICES) private readonly notices: OccasionNotices,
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
    quote: OccasionAdminQuote,
  ): Promise<AdminOccasionView> {
    const now = this.clock.now();
    const saved = await this.transactions.run(async () => {
      const locked = await this.requests.lockForWrite(id);
      if (locked === null) throw new AppError(ErrorCode.NOT_FOUND);
      let current = locked;
      if (isQuoteExpired(locked, now)) {
        const expired = await this.requests.expireIfDue(id, now);
        if (expired !== null) {
          await this.notices.expired(expired);
          current = expired;
        }
      }
      const { request, event } = quoteOccasionRequest(
        current,
        quote,
        await this.settings.get(),
        adminId,
        now,
      );
      const stored = await this.requests.save(request, [event]);
      const number = formatOccasionNumber(stored.number);
      await this.outbox.write(
        `occasion-quoted:${id}:${now.toISOString()}`,
        'notifications.transactional',
        {
          userId: stored.userId,
          occasionRequestId: id,
          kind: 'occasion_quoted',
          number,
          ...(stored.quoteExpiresAt === null
            ? {}
            : { expiresAt: stored.quoteExpiresAt.toISOString() }),
        },
      );
      await this.audit.write({
        actorId: adminId,
        action: OCCASION_AUDIT_ACTIONS.requestQuoted,
        entity: 'occasion_request',
        entityId: id,
        entityLabel: number,
        metadata: {
          from: current.status,
          carcassUnitHalalas: quote.carcassUnit.halalas,
          servicesHalalas: quote.services.halalas,
          deliveryHalalas: quote.delivery.halalas,
          quotedHalalas: stored.quoted?.halalas ?? null,
          depositPct: stored.depositPct,
        },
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
