import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';

export const FEED_LISTING_CONTEXTS = Symbol('FEED_LISTING_CONTEXTS');
export const FEED_BUY_REQUEST_CONTEXTS = Symbol('FEED_BUY_REQUEST_CONTEXTS');

/**
 * One kind of chat context (a listing, or a buy request): the half of chat's
 * `ConversationContextResolver` (feed.md §4.6) that knows its own rows. The listings
 * part provides `FEED_LISTING_CONTEXTS`, the buy-requests part `FEED_BUY_REQUEST_CONTEXTS`,
 * and `FeedConversationContextResolver` dispatches on the context type.
 */
export interface FeedContextSource {
  /** Checks `callerId` may open a NEW conversation and names the other participant; throws feed's errors. */
  open(
    contextId: string,
    callerId: string,
  ): Promise<{
    counterpartUserId: string;
    preview: ConversationContextPreview;
  }>;
  /** After chat created the caller's NEW conversation on this context; absent when there is nothing to record. */
  opened?(
    contextId: string,
    callerId: string,
    conversationId: string,
  ): Promise<void>;
  /** Cards by id, any status, no rule checks; a missing id is absent. */
  previews(
    contextIds: readonly string[],
  ): Promise<Map<string, ConversationContextPreview>>;
}
