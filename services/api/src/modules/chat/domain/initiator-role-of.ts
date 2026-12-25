import type { ChatContextType } from './chat-context-type.type';
import type { ChatRole } from './chat-role.type';

/**
 * The side of whoever opens a conversation on this kind of context (chat.md D1): the
 * caller of a listing is its buyer; the seller responding to a buy request is its seller.
 */
export function initiatorRoleOf(contextType: ChatContextType): ChatRole {
  return contextType === 'feed_listing' ? 'buyer' : 'seller';
}
