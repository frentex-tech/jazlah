import { Inject, Injectable } from '@nestjs/common';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import { ConversationPresenter } from './conversation-presenter';
import type { ConversationView } from './conversation-view.type';
import { loadConversationOf } from './load-conversation-of';

/** One of the caller's conversations (chat.md §5.3); NOT_FOUND for anyone else's. */
@Injectable()
export class GetConversationUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'findById'>,
    @Inject(ConversationPresenter)
    private readonly presenter: Pick<ConversationPresenter, 'present'>,
  ) {}

  async execute(userId: string, id: string): Promise<ConversationView> {
    const conversation = await loadConversationOf(
      this.conversations,
      id,
      userId,
    );
    const [view] = await this.presenter.present(userId, [conversation]);
    return view;
  }
}
