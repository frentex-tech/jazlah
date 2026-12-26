import type { FEED_REJECTION_REASONS } from './feed-rejection-reasons.constants';

export type FeedRejectionReason = (typeof FEED_REJECTION_REASONS)[number];
