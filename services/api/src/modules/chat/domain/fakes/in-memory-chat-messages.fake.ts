import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import { toPage } from '@common/pagination/to-page';
import type { ChatMessage } from '../chat-message.type';
import type { ChatUnread } from '../chat-unread.type';
import type { ConversationSummary } from '../conversation-summary.type';
import type { NewChatMessage } from '../new-chat-message.type';
import type { ChatMessageRepository } from '../ports/chat-message.repository.port';

/** `a` before `b` in `(createdAt, id)` order. */
function compare(a: PageCursor, b: PageCursor): number {
  return (
    a.createdAt.getTime() - b.createdAt.getTime() ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/** ChatMessageRepository in memory, with the client-id and media unique keys (unit tests only). */
export class InMemoryChatMessages implements ChatMessageRepository {
  rows: ChatMessage[] = [];
  private next = 1;

  findById(id: string): Promise<ChatMessage | null> {
    return Promise.resolve(this.rows.find((row) => row.id === id) ?? null);
  }

  findByClientId(
    conversationId: string,
    senderId: string,
    clientMessageId: string,
  ): Promise<ChatMessage | null> {
    return Promise.resolve(
      this.rows.find(
        (row) =>
          row.conversationId === conversationId &&
          row.senderId === senderId &&
          row.clientMessageId === clientMessageId,
      ) ?? null,
    );
  }

  isMediaUsed(mediaId: string): Promise<boolean> {
    return Promise.resolve(this.rows.some((row) => row.mediaId === mediaId));
  }

  insert(message: NewChatMessage): Promise<ChatMessage> {
    if (
      message.mediaId !== null &&
      this.rows.some((row) => row.mediaId === message.mediaId)
    ) {
      return Promise.reject(
        new AppError(ErrorCode.VALIDATION_FAILED, {
          details: [{ field: 'mediaId', constraints: ['isUnusedChatImage'] }],
        }),
      );
    }
    if (
      this.rows.some(
        (row) =>
          row.conversationId === message.conversationId &&
          row.senderId === message.senderId &&
          row.clientMessageId === message.clientMessageId,
      )
    ) {
      return Promise.reject(new AppError(ErrorCode.CONFLICT));
    }
    // Ids grow with the counter, so ties on createdAt still sort in insert order.
    const row: ChatMessage = {
      ...message,
      id: `00000000-0000-4000-a000-${String(this.next++).padStart(12, '0')}`,
      readAt: null,
    };
    this.rows.push(row);
    return Promise.resolve(row);
  }

  listBack(
    conversationId: string,
    page: PageRequest,
  ): Promise<Page<ChatMessage>> {
    return Promise.resolve(keysetPage(this.of(conversationId), page));
  }

  listAfter(
    conversationId: string,
    after: PageCursor,
    limit: number,
  ): Promise<ChatMessage[]> {
    return Promise.resolve(
      this.oldestFirst(conversationId)
        .filter((row) => compare(row, after) > 0)
        .slice(0, limit),
    );
  }

  listOldestFirst(
    conversationId: string,
    until: Date | null,
    page: PageRequest,
  ): Promise<Page<ChatMessage>> {
    const { cursor } = page;
    const rows = this.oldestFirst(conversationId).filter(
      (row) =>
        (until === null || row.createdAt <= until) &&
        (cursor === null || compare(row, cursor) > 0),
    );
    return Promise.resolve(toPage(rows.slice(0, page.limit + 1), page.limit));
  }

  markRead(
    conversationId: string,
    readerId: string,
    upTo: PageCursor,
    at: Date,
  ): Promise<number> {
    let changed = 0;
    this.rows = this.rows.map((row) => {
      if (
        row.conversationId === conversationId &&
        row.senderId !== readerId &&
        row.readAt === null &&
        compare(row, upTo) <= 0
      ) {
        changed += 1;
        return { ...row, readAt: at };
      }
      return row;
    });
    return Promise.resolve(changed);
  }

  summaries(
    conversationIds: readonly string[],
    viewerId: string,
  ): Promise<ReadonlyMap<string, ConversationSummary>> {
    return Promise.resolve(
      new Map(
        conversationIds.map((id) => {
          const rows = this.oldestFirst(id);
          const mineRead = rows.filter(
            (row) => row.senderId === viewerId && row.readAt !== null,
          );
          return [
            id,
            {
              lastMessage: rows.at(-1) ?? null,
              unreadCount: rows.filter(
                (row) => row.senderId !== viewerId && row.readAt === null,
              ).length,
              counterpartReadUpToMessageId: mineRead.at(-1)?.id ?? null,
            },
          ];
        }),
      ),
    );
  }

  /** Counts every conversation's messages not sent by `userId`: the fake rows only hold the user's conversations. */
  unreadOf(userId: string): Promise<ChatUnread> {
    const unread = this.rows.filter(
      (row) => row.senderId !== userId && row.readAt === null,
    );
    return Promise.resolve({
      conversations: new Set(unread.map((row) => row.conversationId)).size,
      messages: unread.length,
    });
  }

  private of(conversationId: string): ChatMessage[] {
    return this.rows.filter((row) => row.conversationId === conversationId);
  }

  private oldestFirst(conversationId: string): ChatMessage[] {
    return this.of(conversationId).sort(compare);
  }
}
