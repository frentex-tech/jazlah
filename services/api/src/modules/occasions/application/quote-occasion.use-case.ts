import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import { isQuoteExpired } from '../domain/is-quote-expired';
import { occasionAnimalLineChange } from '../domain/occasion-animal-line-change';
import type { OccasionAdminQuote } from '../domain/occasion-admin-quote.type';
import { OCCASION_AUDIT_ACTIONS } from '../domain/occasion-audit-actions.constants';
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
import { assertOccasionQuoteNotCovered } from '../domain/assert-occasion-quote-not-covered';
import { quoteOccasionRequest } from '../domain/quote-occasion-request';
import type { AdminOccasionView } from './admin-occasion-view.type';
import { loadAdminOccasionView } from './load-admin-occasion-view';

/**
 * An admin prices a request (contract §4.2) from `needs_quote` or `expired`, else
 * QUOTE_NOT_ALLOWED; NOT_FOUND for none. Under the request's lock: a quote that is due to
 * expire is expired first (so it can be quoted again), then quoted, audited
 * (`occasions.request.quoted`) and the customer gets `occasion_quoted` (keyed by the quote's
 * time so a later quote notifies again), all in one transaction. A linked animal gets its
 * own line at its agreed price first (`occasionAnimalLineChange`, P5U2-1): the admin prices
 * only the customer's lines. The total must be above the animal's deposit and credit
 * (OCCASION_QUOTE_COVERED_BY_ANIMAL, `assertOccasionQuoteNotCovered`); an expiry here keeps
 * the animal, since the request is quoted again in the same transaction.
 */
@Injectable()
export class QuoteOccasionUseCase {
  constructor(
    @Inject(OCCASION_REQUESTS)
    private readonly requests: Pick<
      OccasionRequestRepository,
      'lockForWrite' | 'save' | 'expireIfDue' | 'applyAnimalLineChange'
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
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(OCCASION_LINKED_ANIMALS)
    private readonly linkedAnimals: OccasionLinkedAnimals,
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
      const animal = await this.linkedAnimals.findForRequest(id);
      const change = occasionAnimalLineChange(current.lines, animal);
      if (change.add !== null || change.removeLineIds.length > 0)
        current = await this.requests.applyAnimalLineChange(id, change);
      const { request, event } = quoteOccasionRequest(
        current,
        quote,
        await this.settings.get(),
        adminId,
        now,
      );
      if (request.quoted !== null)
        assertOccasionQuoteNotCovered(request.quoted, animal);
      const stored = await this.requests.save(request, [event]);
      const number = formatOccasionNumber(stored.number);
      await this.notices.quoted(stored);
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
        linkedAnimals: this.linkedAnimals,
        customers: this.customers,
      },
      saved,
      now,
    );
  }
}
