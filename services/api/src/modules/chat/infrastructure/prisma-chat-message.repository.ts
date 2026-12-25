import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageCursor } from '@common/pagination/page-cursor.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import {
  Prisma,
  type ChatMessage as ChatMessageRow,
} from '@infra/database/generated/prisma/client';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ChatMessage } from '../domain/chat-message.type';
import type { ChatUnread } from '../domain/chat-unread.type';
import type { ConversationSummary } from '../domain/conversation-summary.type';
import type { NewChatMessage } from '../domain/new-chat-message.type';
import type { ChatMessageRepository } from '../domain/ports/chat-message.repository.port';
import { toChatMessage } from './chat-message.mapper';
import { violatedConstraint } from './violated-constraint';

/** A file shows in one message only. */
const MEDIA_KEY = 'chat_messages_media_id_key';

/** The message columns under their Prisma names, for raw reads. */
const COLUMNS =
  Prisma.raw(`"id"::text AS "id", "conversation_id"::text AS "conversationId",
  "sender_id"::text AS "senderId", "client_message_id"::text AS "clientMessageId", "type", "body",
  "media_id"::text AS "mediaId", "read_at" AS "readAt", "created_at" AS "createdAt"`);

/** Strictly after `cursor` in `(createdAt, id)` order, as a Prisma `where`. */
function after(cursor: PageCursor) {
  return {
    createdAt: { gte: cursor.createdAt },
    OR: [
      { createdAt: { gt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { gt: cursor.id } },
    ],
  };
}

/** `ChatMessageRepository` on table `chat_messages`. */
@Injectable()
export class PrismaChatMessageRepository implements ChatMessageRepository {
  constructor(private readonly db: DbContext) {}

  async findById(id: string): Promise<ChatMessage | null> {
    const row = await this.query(() =>
      this.db.client.chatMessage.findUnique({ where: { id } }),
    );
    return row === null ? null : toChatMessage(row);
  }

  async findByClientId(
    conversationId: string,
    senderId: string,
    clientMessageId: string,
  ): Promise<ChatMessage | null> {
    const row = await this.query(() =>
      this.db.client.chatMessage.findUnique({
        where: {
          conversationId_senderId_clientMessageId: {
            conversationId,
            senderId,
            clientMessageId,
          },
        },
      }),
    );
    return row === null ? null : toChatMessage(row);
  }

  async isMediaUsed(mediaId: string): Promise<boolean> {
    const row = await this.query(() =>
      this.db.client.chatMessage.findUnique({
        where: { mediaId },
        select: { id: true },
      }),
    );
    return row !== null;
  }

  async insert(message: NewChatMessage): Promise<ChatMessage> {
    try {
      return toChatMessage(
        await this.db.client.chatMessage.create({ data: message }),
      );
    } catch (error) {
      const { mapped, constraint } = violatedConstraint(error);
      if (constraint === MEDIA_KEY) {
        throw new AppError(ErrorCode.VALIDATION_FAILED, {
          details: [{ field: 'mediaId', constraints: ['isUnusedChatImage'] }],
          cause: error,
        });
      }
      throw mapped;
    }
  }

  async listBack(
    conversationId: string,
    page: PageRequest,
  ): Promise<Page<ChatMessage>> {
    const rows = await this.query(() =>
      this.db.client.chatMessage.findMany({
        where: { conversationId, ...keysetAfter(page.cursor) },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toChatMessage),
      nextCursor: found.nextCursor,
    };
  }

  async listAfter(
    conversationId: string,
    cursor: PageCursor,
    limit: number,
  ): Promise<ChatMessage[]> {
    const rows = await this.query(() =>
      this.db.client.chatMessage.findMany({
        where: { conversationId, ...after(cursor) },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit,
      }),
    );
    return rows.map(toChatMessage);
  }

  async listOldestFirst(
    conversationId: string,
    until: Date | null,
    page: PageRequest,
  ): Promise<Page<ChatMessage>> {
    const rows = await this.query(() =>
      this.db.client.chatMessage.findMany({
        where: {
          conversationId,
          AND: [
            until === null ? {} : { createdAt: { lte: until } },
            page.cursor === null ? {} : after(page.cursor),
          ],
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: page.limit + 1,
      }),
    );
    const found = toPage(rows, page.limit);
    return {
      items: found.items.map(toChatMessage),
      nextCursor: found.nextCursor,
    };
  }

  async markRead(
    conversationId: string,
    readerId: string,
    upTo: PageCursor,
    at: Date,
  ): Promise<number> {
    const { count } = await this.query(() =>
      this.db.client.chatMessage.updateMany({
        where: {
          conversationId,
          senderId: { not: readerId },
          readAt: null,
          createdAt: { lte: upTo.createdAt },
          OR: [
            { createdAt: { lt: upTo.createdAt } },
            { createdAt: upTo.createdAt, id: { lte: upTo.id } },
          ],
        },
        data: { readAt: at },
      }),
    );
    return count;
  }

  async summaries(
    conversationIds: readonly string[],
    viewerId: string,
  ): Promise<ReadonlyMap<string, ConversationSummary>> {
    const ids = [...conversationIds];
    const [last, readUpTo, unread] = await Promise.all([
      this.query(
        () =>
          this.db.client.$queryRaw<ChatMessageRow[]>`
          SELECT DISTINCT ON ("conversation_id") ${COLUMNS} FROM "chat_messages"
          WHERE "conversation_id" = ANY(${ids}::uuid[])
          ORDER BY "conversation_id", "created_at" DESC, "id" DESC`,
      ),
      this.query(
        () => this.db.client.$queryRaw<
          { conversationId: string; id: string }[]
        >`
          SELECT DISTINCT ON ("conversation_id") "conversation_id"::text AS "conversationId", "id"::text AS "id"
          FROM "chat_messages"
          WHERE "conversation_id" = ANY(${ids}::uuid[])
            AND "sender_id" = ${viewerId}::uuid AND "read_at" IS NOT NULL
          ORDER BY "conversation_id", "created_at" DESC, "id" DESC`,
      ),
      this.query(() =>
        this.db.client.chatMessage.groupBy({
          by: ['conversationId'],
          where: {
            conversationId: { in: ids },
            senderId: { not: viewerId },
            readAt: null,
          },
          _count: { _all: true },
        }),
      ),
    ]);
    const lastBy = new Map(
      last.map((row) => [row.conversationId, toChatMessage(row)]),
    );
    const readBy = new Map(readUpTo.map((row) => [row.conversationId, row.id]));
    const unreadBy = new Map(
      unread.map((row) => [row.conversationId, row._count._all]),
    );
    return new Map(
      ids.map((id) => [
        id,
        {
          lastMessage: lastBy.get(id) ?? null,
          unreadCount: unreadBy.get(id) ?? 0,
          counterpartReadUpToMessageId: readBy.get(id) ?? null,
        },
      ]),
    );
  }

  async unreadOf(userId: string): Promise<ChatUnread> {
    const groups = await this.query(() =>
      this.db.client.chatMessage.groupBy({
        by: ['conversationId'],
        where: {
          readAt: null,
          senderId: { not: userId },
          conversation: { OR: [{ buyerId: userId }, { sellerId: userId }] },
        },
        _count: { _all: true },
      }),
    );
    return {
      conversations: groups.length,
      messages: groups.reduce((sum, group) => sum + group._count._all, 0),
    };
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
