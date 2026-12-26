import type { PageRequest } from '@common/pagination/page-request.type';

/** Which transcript page to read: messages with `createdAt <= until`, oldest first, after `page.cursor` (chat.md §9). */
export type TranscriptQuery = Readonly<{
  conversationId: string;
  until: Date;
  page: PageRequest;
}>;
