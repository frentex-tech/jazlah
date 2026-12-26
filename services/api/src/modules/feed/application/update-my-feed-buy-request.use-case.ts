import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { assertNeededBy } from './assert-needed-by';
import { assertUnitWeight } from '../domain/assert-unit-weight';
import { buyRequestExpiresAt } from './buy-request-expires-at';
import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import {
  assertBuyRequestAction,
  buyRequestStatusAt,
} from '../domain/feed-buy-request.state-machine';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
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
import { assertMyFeedBuyRequest } from './assert-my-feed-buy-request';
import { checkFeedBuyRequestType } from './check-feed-buy-request-type';
import { FeedEligibility } from './feed-eligibility';
import { loadFeedBuyRequestView } from './load-feed-buy-request-view';
import type { MyFeedBuyRequestView } from './my-feed-buy-request-view.type';
import { toMyFeedBuyRequestView } from './to-my-feed-buy-request-view';
import type { UpdateMyFeedBuyRequestCommand } from './update-my-feed-buy-request-command.type';

/** The stored fields of `request` with `changes` over them; a unit moved to ton or kg drops a weight not sent again. */
function merge(
  request: FeedBuyRequest,
  changes: Partial<FeedBuyRequestFields>,
): FeedBuyRequestFields {
  const unit = changes.unit ?? request.unit;
  return {
    typeId: changes.typeId ?? request.type.id,
    quantity: changes.quantity ?? request.quantity,
    unit,
    unitWeightKg:
      changes.unitWeightKg !== undefined
        ? changes.unitWeightKg
        : unit === 'bale' || unit === 'bag'
          ? request.unitWeightKg
          : null,
    budgetHalalasPerUnit:
      changes.budgetHalalasPerUnit !== undefined
        ? changes.budgetHalalasPerUnit
        : request.budgetHalalasPerUnit,
    city: changes.city ?? request.city,
    location:
      changes.location !== undefined ? changes.location : request.location,
    neededBy:
      changes.neededBy !== undefined ? changes.neededBy : request.neededBy,
    notes: changes.notes !== undefined ? changes.notes : request.notes,
  };
}

/**
 * The owner edits an `open` request (feed.md §2.3): it stays open; `expiresAt` is kept
 * unless `neededBy` changes, then recomputed from it and the original `createdAt` (§6:
 * a settings change leaves existing requests alone). Another status is
 * FEED_BUY_REQUEST_ACTION_NOT_ALLOWED; a new type must be visible (FEED_TYPE_HIDDEN), a
 * new `neededBy` today to today + 60 days. The member and ban checks run first (§4.5, K-11).
 */
@Injectable()
export class UpdateMyFeedBuyRequestUseCase {
  constructor(
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<
      FeedBuyRequestRepository,
      'lockById' | 'typeOf' | 'update' | 'findById'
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
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    command: UpdateMyFeedBuyRequestCommand,
  ): Promise<MyFeedBuyRequestView> {
    const { id, userId, changes } = command;
    await this.eligibility.assertMember(userId);
    await this.eligibility.assertNotBanned(userId);
    await this.transactions.run(async () => {
      const now = this.clock.now();
      const request = assertMyFeedBuyRequest(
        await this.requests.lockById(id),
        userId,
      );
      assertBuyRequestAction(buyRequestStatusAt(request, now), 'edit');
      const fields = merge(request, changes);
      assertUnitWeight(fields.unit, fields.unitWeightKg);
      if (changes.neededBy !== undefined && changes.neededBy !== null) {
        assertNeededBy(changes.neededBy, now);
      }
      if (fields.typeId !== request.type.id) {
        await checkFeedBuyRequestType(this.requests, fields.typeId);
      }
      // shortcut: a new neededBy uses today's buyRequestDays (the creation cap is not stored); store it if that matters.
      const expiresAt =
        changes.neededBy === undefined
          ? request.expiresAt
          : buyRequestExpiresAt(
              request.createdAt,
              fields.neededBy,
              (await this.settings.get()).buyRequestDays,
            );
      await this.requests.update(id, fields, expiresAt);
    });
    const request = assertMyFeedBuyRequest(
      await this.requests.findById(id),
      userId,
    );
    // Not banned: assertNotBanned above refused that.
    return toMyFeedBuyRequestView(
      await loadFeedBuyRequestView(this.names, request, this.clock.now()),
      false,
    );
  }
}
