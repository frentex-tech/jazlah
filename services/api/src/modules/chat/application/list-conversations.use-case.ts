import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import {
  CONVERSATIONS,
  type ConversationRepository,
} from '../domain/ports/conversation.repository.port';
import { ConversationPresenter } from './conversation-presenter';
import type { ConversationView } from './conversation-view.type';

/** The caller's conversations with at least one message, newest message first (chat.md §5.2). */
@Injectable()
export class ListConversationsUseCase {
  constructor(
    @Inject(CONVERSATIONS)
    private readonly conversations: Pick<ConversationRepository, 'listFor'>,
    @Inject(ConversationPresenter)
    private readonly presenter: Pick<ConversationPresenter, 'present'>,
  ) {}

  async execute(
    userId: string,
    page: PageRequest,
  ): Promise<Page<ConversationView>> {
    const found = await this.conversations.listFor(userId, page);
    return {
      items: await this.presenter.present(userId, found.items),
      nextCursor: found.nextCursor,
    };
  }
}
