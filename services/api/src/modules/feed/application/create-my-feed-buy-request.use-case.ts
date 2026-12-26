import { Inject, Injectable } from '@nestjs/common';
import { hashRequestBody } from '@common/crypto/hash-request-body';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertNeededBy } from './assert-needed-by';
import { assertUnitWeight } from '../domain/assert-unit-weight';
import { buyRequestExpiresAt } from './buy-request-expires-at';
import { FEED_BUY_REQUEST_LIMITS } from '../domain/feed-buy-request-limits.constants';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_FIRST_NAMES,
  type FeedFirstNames,
} from '../domain/ports/feed-first-names.port';
import {
  FEED_SETTINGS,
  type FeedSettingsRepository,
} from '../domain/ports/feed-settings.repository.port';
import { checkFeedBuyRequestType } from './check-feed-buy-request-type';
import type { CreateMyFeedBuyRequestCommand } from './create-my-feed-buy-request-command.type';
import { FeedEligibility } from './feed-eligibility';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';
import type { MyFeedBuyRequestView } from './my-feed-buy-request-view.type';
import { toMyFeedBuyRequestView } from './to-my-feed-buy-request-view';

const OPERATION = 'feed-buy-request';

/**
 * A customer posts a buy request (feed.md §4.5): `open`, expiring at the earlier of the
 * end of `neededBy` and `now + buyRequestDays`. At most 10 open per customer
 * (FEED_BUY_REQUEST_LIMIT, the requester's posts serialised). Keyed by the customer and
 * `Idempotency-Key`: a repeat with the same body answers the first request with
 * `created: false` (200, O-1), another body is IDEMPOTENCY_KEY_REUSED, a refusal keeps
 * nothing. A banned customer is refused first (K-11).
 */
@Injectable()
export class CreateMyFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'typeOf' | 'lockRequester' | 'countOpen' | 'create' | 'findById'
    >,
    @Inject(FEED_SETTINGS)
    private readonly settings: Pick<FeedSettingsRepository, 'get'>,
    @Inject(FEED_FIRST_NAMES) private readonly names: FeedFirstNames,
    @Inject(FeedEligibility)
    private readonly eligibility: Pick<
      FeedEligibility,
      'assertMember' | 'assertNotBanned'
    >,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(IdempotencyRunner)
    private readonly idempotency: Pick<IdempotencyRunner, 'runOnce'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: CreateMyFeedBuyRequestCommand,
  ): Promise<{ view: MyFeedBuyRequestView; created: boolean }> {
    const { idempotencyKey, userId, ...fields } = command;
    await this.eligibility.assertMember(userId);
    await this.eligibility.assertNotBanned(userId);
    let created = false;
    const { requestId } = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${userId}:${idempotencyKey}`,
        async () => {
          const now = this.clock.now();
          assertUnitWeight(fields.unit, fields.unitWeightKg);
          if (fields.neededBy !== null) assertNeededBy(fields.neededBy, now);
          await checkFeedBuyRequestType(this.requests, fields.typeId);
          await this.requests.lockRequester(userId);
          const max = FEED_BUY_REQUEST_LIMITS.maxOpen;
          if ((await this.requests.countOpen(userId, now)) >= max) {
            throw new AppError(ErrorCode.FEED_BUY_REQUEST_LIMIT, {
              details: { max },
            });
          }
          const { buyRequestDays } = await this.settings.get();
          const id = await this.requests.create({
            ...fields,
            requesterId: userId,
            createdAt: now,
            expiresAt: buyRequestExpiresAt(
              now,
              fields.neededBy,
              buyRequestDays,
            ),
          });
          created = true;
          return { requestId: id };
        },
        hashRequestBody(fields),
      ),
    );
    const request = await this.requests.findById(requestId);
    if (request === null) throw new AppError(ErrorCode.NOT_FOUND);
    return {
      // Not banned: assertNotBanned above refused that.
      view: toMyFeedBuyRequestView(
        await loadFeedBuyRequestView(this.names, request, this.clock.now()),
        false,
      ),
      created,
    };
  }
}
