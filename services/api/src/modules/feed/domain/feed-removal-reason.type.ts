import type { FEED_REMOVAL_REASONS } from './feed-removal-reasons.constants';

export type FeedRemovalReason = (typeof FEED_REMOVAL_REASONS)[number];
