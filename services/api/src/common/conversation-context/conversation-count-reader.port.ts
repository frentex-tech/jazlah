import type { ConversationContextRef } from './conversation-context.port';

/** Conversation counts per context (chat.md §4). Chat provides it; feed reads it for «إعلاناتي». */
export interface ConversationCountReader {
  /** Conversations per context; a context with none is absent from the map. Key: `${contextType}:${contextId}`. */
  countByContexts(
    refs: readonly ConversationContextRef[],
  ): Promise<Map<string, number>>;
}

export const CONVERSATION_COUNT_READER = Symbol('CONVERSATION_COUNT_READER');
