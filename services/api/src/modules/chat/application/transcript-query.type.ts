import type { PageRequest } from '@common/pagination/page-request.type';

/** What moderation reads of a conversation: up to `until` (the report time), a page at a time. */
export type TranscriptQuery = Readonly<{
  conversationId: string;
  until: Date;
  page: PageRequest;
}>;
