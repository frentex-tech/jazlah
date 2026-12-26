import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEED_LISTING_ACTIONS } from './feed-listing-actions.constants';
import type { FeedListingAction } from './feed-listing-action.type';
import type { FeedListingPlan } from './feed-listing-plan.type';
import type { FeedListingStatus } from './feed-listing-status.type';

type Row = Readonly<{
  action: FeedListingAction;
  from: readonly FeedListingStatus[];
  /** null: the status stays. */
  to: FeedListingStatus | null;
  noop?: true;
  renews?: true;
  checksLimit?: true;
}>;

/**
 * feed.md §2.2, the owner's rows; the system's expiry and the admin's remove and restore
 * are elsewhere (the expiry job, moderation). `from` is the status as of now (D-7).
 */
const RULES: readonly Row[] = [
  { action: 'pause', from: ['active'], to: 'paused' },
  { action: 'pause', from: ['paused'], to: null, noop: true },
  { action: 'resume', from: ['paused'], to: 'active', checksLimit: true },
  { action: 'resume', from: ['active'], to: null, noop: true },
  { action: 'renew', from: ['active', 'paused'], to: null, renews: true },
  {
    action: 'renew',
    from: ['expired'],
    to: 'active',
    renews: true,
    checksLimit: true,
  },
  { action: 'edit', from: ['active', 'paused', 'expired'], to: null },
  { action: 'delete', from: ['active', 'paused', 'expired'], to: 'deleted' },
  { action: 'delete', from: ['deleted'], to: null, noop: true },
];

/** The row for `action` from `status`, or FEED_LISTING_ACTION_NOT_ALLOWED with `details: {status, action}`. */
export function planFeedListingAction(
  status: FeedListingStatus,
  action: FeedListingAction,
): FeedListingPlan {
  const rule = RULES.find(
    (row) => row.action === action && row.from.includes(status),
  );
  if (rule === undefined) {
    throw new AppError(ErrorCode.FEED_LISTING_ACTION_NOT_ALLOWED, {
      details: { status, action },
    });
  }
  return {
    to: rule.to ?? status,
    noop: rule.noop === true,
    renews: rule.renews === true,
    checksLimit: rule.checksLimit === true,
  };
}

/** What a seller moderation banned may still do (K-11): take content down, not put it up. */
const BANNED_ACTIONS: readonly FeedListingAction[] = ['pause', 'delete'];

/**
 * `allowedActions` of the owner view: the actions with a row from `status`, no-ops left
 * out, in FEED_LISTING_ACTIONS order; for a banned owner only BANNED_ACTIONS.
 */
export function allowedFeedListingActions(
  status: FeedListingStatus,
  ownerBanned: boolean,
): FeedListingAction[] {
  return FEED_LISTING_ACTIONS.filter(
    (action) =>
      (!ownerBanned || BANNED_ACTIONS.includes(action)) &&
      RULES.some(
        (row) =>
          row.action === action &&
          row.noop !== true &&
          row.from.includes(status),
      ),
  );
}
