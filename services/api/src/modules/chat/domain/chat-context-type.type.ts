/**
 * What a conversation is about: the values of `conversations.context_type`. The same union
 * as `ConversationContextType` (common/conversation-context), declared here because
 * domain/ may not import that folder (R8).
 */
export type ChatContextType = 'feed_listing' | 'feed_buy_request';
