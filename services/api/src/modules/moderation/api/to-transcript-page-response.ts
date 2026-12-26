import { toNextCursor } from '@common/pagination/to-next-cursor';
import type { TranscriptView } from '../application/transcript-view.type';
import type { TranscriptPageResponseDto } from './dto/transcript-page-response.dto';
import { toSignedFileResponse } from './to-signed-file-response';

/** One page of a reported conversation's transcript (contract §5.4). */
export function toTranscriptPageResponse(
  view: TranscriptView,
): TranscriptPageResponseDto {
  return {
    conversationId: view.conversationId,
    participants: view.participants.map(({ id, name }) => ({ id, name })),
    items: view.page.items.map((message) => ({
      id: message.id,
      senderId: message.senderId,
      type: message.type,
      body: message.body,
      image: toSignedFileResponse(message.image),
      readAt: message.readAt?.toISOString() ?? null,
      createdAt: message.createdAt.toISOString(),
    })),
    nextCursor: toNextCursor(view.page),
  };
}
