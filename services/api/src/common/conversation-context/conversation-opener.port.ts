import type { ConversationContextType } from './conversation-context.port';

/** Who opens a conversation on which context (chat.md §4). */
export interface OpenConversationInput {
  contextType: ConversationContextType;
  contextId: string;
  initiatorId: string;
}

/**
 * Opens a conversation, or returns the existing one (chat.md §5.1). Chat provides it; feed's
 * respond calls it, so feed never imports the chat module. Answers chat's conversation JSON
 * for the initiator (`ConversationResponseDto` from `@modules/chat`, chat.md §3.1) and throws
 * chat's and feed's errors as POST /v1/customer/conversations does.
 */
export interface ConversationOpener {
  open(input: OpenConversationInput): Promise<{ readonly id: string }>;
}

export const CONVERSATION_OPENER = Symbol('CONVERSATION_OPENER');
