import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { ChatMessageView } from './chat-message-view.type';

/** A page of messages and where the next starts (null: none, and always for a resync). */
export type ChatMessagePage = Readonly<{
  items: readonly ChatMessageView[];
  nextCursor: PageCursor | null;
}>;
