import { z } from 'zod';
import type { FeedPostType } from '../domain/feed-post-type.type';

/** A report's `context_type`, free text read back through this schema (R21; check `feed_reports_context_type_check`). */
export const FEED_POST_TYPE_SCHEMA = z.enum([
  'feed_listing',
  'feed_buy_request',
] as const satisfies readonly FeedPostType[]);
