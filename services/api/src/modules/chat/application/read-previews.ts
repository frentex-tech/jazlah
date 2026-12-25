import type {
  ConversationContextPreview,
  ConversationContextResolver,
} from '@common/conversation-context/conversation-context.port';
import type { Conversation } from '../domain/conversation.type';
import { contextKey } from './context-key';
import { REMOVED_CONTEXT_PREVIEW } from './removed-context-preview.constants';

/**
 * The context cards of these conversations in one resolver call, by conversation id: the
 * removed card for a context feed can't find, and for every one without a resolver.
 */
export async function readPreviews(
  resolver: Pick<ConversationContextResolver, 'previews'> | undefined,
  conversations: readonly Conversation[],
): Promise<ReadonlyMap<string, ConversationContextPreview>> {
  const refs = conversations.map(({ contextType, contextId }) => ({
    contextType,
    contextId,
  }));
  const found =
    resolver === undefined || refs.length === 0
      ? new Map<string, ConversationContextPreview>()
      : await resolver.previews(refs);
  return new Map(
    conversations.map((conversation) => [
      conversation.id,
      found.get(contextKey(conversation)) ?? REMOVED_CONTEXT_PREVIEW,
    ]),
  );
}
