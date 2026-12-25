import type { PageRequest } from '@common/pagination/page-request.type';

/** Which messages to read (chat.md §5.5): back-scroll by page, or resync after a message. */
export type ListChatMessagesQuery = Readonly<
  | { mode: 'back'; page: PageRequest }
  | { mode: 'after'; after: string; limit: number }
>;
