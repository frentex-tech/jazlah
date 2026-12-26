/** What a conversation is about (chat.md §4). Feed provides the resolver; chat consumes it. */
export type ConversationContextType = 'feed_listing' | 'feed_buy_request';

/** The context card a conversation shows; read fresh on every read. */
export interface ConversationContextPreview {
  /** The listing title as the seller wrote it; null for a buy request (the client builds its line) and for a context that no longer exists. */
  title: string | null;
  /** The feed type's name in both languages (feed.md); null when the context no longer exists. */
  typeName: { ar: string; en: string } | null;
  /** The listing's or request's quantity in `unit`; null when the context no longer exists. */
  quantity: number | null;
  imageUrl: string | null;
  /** Feed's raw status of the listing or buy request (feed.md). */
  status: string;
  /** True only for an active listing or an open buy request. */
  available: boolean;
  priceHalalasPerUnit: number | null;
  /** Feed's unit code: `bale` | `ton` | `kg` | `bag` (feed.md), or null. */
  unit: string | null;
  /** The weight of one bale or bag in kg, when the seller gave it (feed.md); null otherwise. */
  unitWeightKg: number | null;
}

export interface ConversationContextRef {
  contextType: ConversationContextType;
  contextId: string;
}

export interface ConversationContextResolver {
  /**
   * Checks that `callerId` may open a NEW conversation on this context and names the other
   * participant. Throws feed's errors (FEED_LISTING_NOT_AVAILABLE, FEED_BUY_REQUEST_CLOSED,
   * FEED_SELLER_REQUIRED, FEED_LISTING_NOT_FOUND, FEED_BUY_REQUEST_NOT_FOUND).
   */
  open(
    ref: ConversationContextRef,
    callerId: string,
  ): Promise<{
    counterpartUserId: string;
    preview: ConversationContextPreview;
  }>;
  /**
   * Called once chat has created `callerId`'s NEW conversation on this context (not for an
   * existing one, nor the loser of a parallel open): feed records a buy request's
   * response here, with `conversationId` for its notice (#998). Optional: a resolver with
   * nothing to record leaves it out.
   */
  opened?(
    ref: ConversationContextRef,
    callerId: string,
    conversationId: string,
  ): Promise<void>;
  /** Cards for many contexts, without rule checks; a missing context is absent from the map. Key: `${contextType}:${contextId}`. */
  previews(
    refs: readonly ConversationContextRef[],
  ): Promise<Map<string, ConversationContextPreview>>;
}

export const CONVERSATION_CONTEXT_RESOLVER = Symbol(
  'CONVERSATION_CONTEXT_RESOLVER',
);
