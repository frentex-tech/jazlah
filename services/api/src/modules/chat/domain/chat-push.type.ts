/** A new-message push to the recipient's devices (chat.md §10). */
export type ChatPush = Readonly<{
  /** The message id: the push's id. */
  messageId: string;
  conversationId: string;
  destinations: readonly string[];
  title: string;
  body: string;
}>;
