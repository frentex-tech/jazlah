import type { Conversation } from './conversation.type';

/** The other participant of `userId` (a participant). */
export function counterpartOf(
  conversation: Conversation,
  userId: string,
): string {
  return conversation.buyerId === userId
    ? conversation.sellerId
    : conversation.buyerId;
}
