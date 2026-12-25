/** The tab badge (chat.md §5.4). */
export type ChatUnread = Readonly<{
  /** Conversations with at least one unread message. */
  conversations: number;
  /** Their unread messages, in total. */
  messages: number;
}>;
