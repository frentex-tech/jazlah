import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { ChatContextType } from '../chat-context-type.type';
import type { ChatRole } from '../chat-role.type';
import type { Conversation } from '../conversation.type';
import type { NewConversation } from '../new-conversation.type';
import type { ConversationRepository } from '../ports/conversation.repository.port';

/** ConversationRepository in memory, with the pair's unique key (unit tests only). */
export class InMemoryConversations implements ConversationRepository {
  rows: Conversation[] = [];
  locked: string[] = [];
  private next = 1;

  constructor(private readonly now: () => Date) {}

  findById(id: string): Promise<Conversation | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  findOnContext(
    contextType: ChatContextType,
    contextId: string,
    role: ChatRole,
    userId: string,
  ): Promise<Conversation | null> {
    return Promise.resolve(
      this.rows.find(
        (row) =>
          row.contextType === contextType &&
          row.contextId === contextId &&
          (role === 'buyer' ? row.buyerId : row.sellerId) === userId,
      ) ?? null,
    );
  }

  create(conversation: NewConversation): Promise<Conversation | null> {
    if (
      this.rows.some(
        (row) =>
          row.contextType === conversation.contextType &&
          row.contextId === conversation.contextId &&
          row.buyerId === conversation.buyerId &&
          row.sellerId === conversation.sellerId,
      )
    ) {
      return Promise.resolve(null);
    }
    const row: Conversation = {
      ...conversation,
      id: `conversation-${this.next++}`,
      lastMessageAt: null,
      createdAt: this.now(),
    };
    this.rows.push(row);
    return Promise.resolve(row);
  }

  lockForWrite(id: string): Promise<Conversation | null> {
    this.locked.push(id);
    return this.findById(id);
  }

  touch(id: string, lastMessageAt: Date): Promise<void> {
    this.rows = this.rows.map((row) =>
      row.id === id ? { ...row, lastMessageAt } : row,
    );
    return Promise.resolve();
  }

  listFor(userId: string, page: PageRequest): Promise<Page<Conversation>> {
    const mine = this.rows
      .filter(
        (row) =>
          row.lastMessageAt !== null &&
          (row.buyerId === userId || row.sellerId === userId),
      )
      .map((row) => ({ row, id: row.id, createdAt: row.lastMessageAt! }));
    const found = keysetPage(mine, page);
    return Promise.resolve({
      items: found.items.map((item) => item.row),
      nextCursor: found.nextCursor,
    });
  }

  listOnContext(
    userId: string,
    context: Readonly<{ contextType: ChatContextType; contextId: string }>,
    page: PageRequest,
  ): Promise<Page<Conversation>> {
    return Promise.resolve(
      keysetPage(
        this.rows.filter(
          (row) =>
            row.contextType === context.contextType &&
            row.contextId === context.contextId &&
            (row.buyerId === userId || row.sellerId === userId),
        ),
        page,
      ),
    );
  }

  between(userId: string, otherId: string): Promise<Conversation[]> {
    return Promise.resolve(
      this.rows.filter(
        (row) =>
          (row.buyerId === userId && row.sellerId === otherId) ||
          (row.buyerId === otherId && row.sellerId === userId),
      ),
    );
  }
}
