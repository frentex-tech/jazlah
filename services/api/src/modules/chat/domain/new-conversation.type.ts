import type { Conversation } from './conversation.type';

/** A conversation to insert. */
export type NewConversation = Pick<
  Conversation,
  'contextType' | 'contextId' | 'buyerId' | 'sellerId'
>;
