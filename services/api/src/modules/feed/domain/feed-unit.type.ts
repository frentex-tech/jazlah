import type { FEED_UNITS } from './feed-units.constants';

/** A unit a listing or buy request is counted in (feed.md D-2). */
export type FeedUnit = (typeof FEED_UNITS)[number];
