import type {
  ConversationContextPreview,
  ConversationContextType,
} from '@common/conversation-context/conversation-context.port';

/** A conversation's context card (chat.md §3.1 `context`): feed's preview with its type and id. */
export type ConversationContextCard = Readonly<
  { type: ConversationContextType; id: string } & ConversationContextPreview
>;
