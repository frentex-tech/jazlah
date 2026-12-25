import type { ChatRole } from './chat-role.type';
import type { Conversation } from './conversation.type';

/** `userId`'s side in the conversation; null when they are not a participant. */
export function roleOf(
  conversation: Conversation,
  userId: string,
): ChatRole | null {
  if (conversation.buyerId === userId) return 'buyer';
  if (conversation.sellerId === userId) return 'seller';
  return null;
}
