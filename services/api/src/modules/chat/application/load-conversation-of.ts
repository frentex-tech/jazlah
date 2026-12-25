import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Conversation } from '../domain/conversation.type';
import type { ConversationRepository } from '../domain/ports/conversation.repository.port';
import { roleOf } from '../domain/role-of';

/** The conversation, when `userId` is in it; NOT_FOUND otherwise (another's too, chat.md §5.3). */
export async function loadConversationOf(
  conversations: Pick<ConversationRepository, 'findById'>,
  id: string,
  userId: string,
): Promise<Conversation> {
  const conversation = await conversations.findById(id);
  if (conversation === null || roleOf(conversation, userId) === null) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }
  return conversation;
}
