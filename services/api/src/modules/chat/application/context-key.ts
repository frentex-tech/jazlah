import type { ConversationContextRef } from '@common/conversation-context/conversation-context.port';

/** The key of a context in the resolver's and the count reader's maps: `${contextType}:${contextId}`. */
export function contextKey(ref: ConversationContextRef): string {
  return `${ref.contextType}:${ref.contextId}`;
}
