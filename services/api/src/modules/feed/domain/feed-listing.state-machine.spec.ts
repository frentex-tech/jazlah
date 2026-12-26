import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEED_LISTING_ACTIONS } from './feed-listing-actions.constants';
import type { FeedListingAction } from './feed-listing-action.type';
import {
  allowedFeedListingActions,
  planFeedListingAction,
} from './feed-listing.state-machine';
import { feedListingStatusAsOf } from './feed-listing-status-as-of';
import { FEED_LISTING_STATUSES } from './feed-listing-statuses.constants';
import type { FeedListingStatus } from './feed-listing-status.type';

type Row = [FeedListingStatus, FeedListingAction, string];

/** feed.md §2.2, every status × action: `to/noop/renews/limit` or `refused`. */
const TABLE: Row[] = [
  ['active', 'edit', 'active'],
  ['active', 'pause', 'paused'],
  ['active', 'resume', 'active noop'],
  ['active', 'renew', 'active renews'],
  ['active', 'delete', 'deleted'],
  ['paused', 'edit', 'paused'],
  ['paused', 'pause', 'paused noop'],
  ['paused', 'resume', 'active limit'],
  ['paused', 'renew', 'paused renews'],
  ['paused', 'delete', 'deleted'],
  ['expired', 'edit', 'expired'],
  ['expired', 'pause', 'refused'],
  ['expired', 'resume', 'refused'],
  ['expired', 'renew', 'active renews limit'],
  ['expired', 'delete', 'deleted'],
  ['removed', 'edit', 'refused'],
  ['removed', 'pause', 'refused'],
  ['removed', 'resume', 'refused'],
  ['removed', 'renew', 'refused'],
  ['removed', 'delete', 'refused'],
  ['deleted', 'edit', 'refused'],
  ['deleted', 'pause', 'refused'],
  ['deleted', 'resume', 'refused'],
  ['deleted', 'renew', 'refused'],
  ['deleted', 'delete', 'deleted noop'],
];

function describePlan(status: FeedListingStatus, action: FeedListingAction) {
  try {
    const plan = planFeedListingAction(status, action);
    return [
      plan.to,
      ...(plan.noop ? ['noop'] : []),
      ...(plan.renews ? ['renews'] : []),
      ...(plan.checksLimit ? ['limit'] : []),
    ].join(' ');
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(
      ErrorCode.FEED_LISTING_ACTION_NOT_ALLOWED,
    );
    expect((error as AppError).details).toEqual({ status, action });
    return 'refused';
  }
}

describe('feed listing state machine', () => {
  it('covers every status and action', () => {
    expect(TABLE).toHaveLength(
      FEED_LISTING_STATUSES.length * FEED_LISTING_ACTIONS.length,
    );
  });

  it.each(TABLE)('%s + %s → %s', (status, action, expected) => {
    expect(describePlan(status, action)).toBe(expected);
  });

  it.each([
    ['active', ['edit', 'pause', 'renew', 'delete']],
    ['paused', ['edit', 'resume', 'renew', 'delete']],
    ['expired', ['edit', 'renew', 'delete']],
    ['removed', []],
    ['deleted', []],
  ] as const)('allows %s: %j, no-ops left out', (status, actions) => {
    expect(allowedFeedListingActions(status, false)).toEqual(actions);
  });

  it.each([
    ['active', ['pause', 'delete']],
    ['paused', ['delete']],
    ['expired', ['delete']],
    ['removed', []],
    ['deleted', []],
  ] as const)('a banned owner on %s: only %j (K-11)', (status, actions) => {
    expect(allowedFeedListingActions(status, true)).toEqual(actions);
  });
});

describe('feedListingStatusAsOf (D-7)', () => {
  const expiresAt = new Date('2027-01-24T09:00:00.000Z');
  const before = new Date(expiresAt.getTime() - 1);

  it.each(['active', 'paused'] as const)(
    'reads %s until expiresAt, expired from it',
    (status) => {
      expect(feedListingStatusAsOf({ status, expiresAt }, before)).toBe(status);
      expect(feedListingStatusAsOf({ status, expiresAt }, expiresAt)).toBe(
        'expired',
      );
    },
  );

  it.each(['expired', 'removed', 'deleted'] as const)(
    'keeps %s after expiresAt',
    (status) => {
      expect(feedListingStatusAsOf({ status, expiresAt }, expiresAt)).toBe(
        status,
      );
    },
  );
});
