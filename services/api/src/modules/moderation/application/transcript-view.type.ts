import type { Page } from '@common/pagination/page.type';
import type { NamedUserRef } from '../domain/named-user-ref.type';
import type { TranscriptMessage } from '../domain/transcript-message.type';

/** One page of a reported conversation's transcript (contract §5.4). */
export type TranscriptView = Readonly<{
  conversationId: string;
  participants: readonly NamedUserRef[];
  page: Page<TranscriptMessage>;
}>;
