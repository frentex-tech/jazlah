import { Inject, Injectable } from '@nestjs/common';
import type {
  ConversationContextPreview,
  ConversationContextRef,
  ConversationContextResolver,
  ConversationContextType,
} from '@common/conversation-context/conversation-context.port';
import {
  FEED_BUY_REQUEST_CONTEXTS,
  FEED_LISTING_CONTEXTS,
  type FeedContextSource,
} from './feed-context-source.port';

/**
 * Feed's side of chat's context port (feed.md §4.6, `CONVERSATION_CONTEXT_RESOLVER`):
 * each context type goes to its source, listings or buy requests. `previews` reads each
 * type in one batch and keys the cards `${type}:${id}`.
 */
@Injectable()
export class FeedConversationContextResolver implements ConversationContextResolver {
  private readonly sources: Readonly<
    Record<ConversationContextType, FeedContextSource>
  >;

  constructor(
    @Inject(FEED_LISTING_CONTEXTS) listings: FeedContextSource,
    @Inject(FEED_BUY_REQUEST_CONTEXTS) buyRequests: FeedContextSource,
  ) {
    this.sources = { feed_listing: listings, feed_buy_request: buyRequests };
  }

  open(
    ref: ConversationContextRef,
    callerId: string,
  ): Promise<{
    counterpartUserId: string;
    preview: ConversationContextPreview;
  }> {
    return this.sources[ref.contextType].open(ref.contextId, callerId);
  }

  async opened(
    ref: ConversationContextRef,
    callerId: string,
    conversationId: string,
  ): Promise<void> {
    await this.sources[ref.contextType].opened?.(
      ref.contextId,
      callerId,
      conversationId,
    );
  }

  async previews(
    refs: readonly ConversationContextRef[],
  ): Promise<Map<string, ConversationContextPreview>> {
    const merged = new Map<string, ConversationContextPreview>();
    for (const type of Object.keys(this.sources) as ConversationContextType[]) {
      const ids = [
        ...new Set(
          refs
            .filter((ref) => ref.contextType === type)
            .map((ref) => ref.contextId),
        ),
      ];
      if (ids.length === 0) continue;
      for (const [id, preview] of await this.sources[type].previews(ids)) {
        merged.set(`${type}:${id}`, preview);
      }
    }
    return merged;
  }
}
