import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { ChatContextType } from '../domain/chat-context-type.type';
import type { ChatRole } from '../domain/chat-role.type';
import type { Conversation } from '../domain/conversation.type';
import type { NewConversation } from '../domain/new-conversation.type';
import type { ConversationRepository } from '../domain/ports/conversation.repository.port';
import { toConversation } from './conversation.mapper';
import { violatedConstraint } from './violated-constraint';

/** The pair's unique key: a parallel open of the same pair. */
const PAIR_KEY = 'conversations_context_pair_key';

/** `ConversationRepository` on table `conversations`. */
@Injectable()
export class PrismaConversationRepository implements ConversationRepository {
  constructor(private readonly db: DbContext) {}

  async findById(id: string): Promise<Conversation | null> {
    const row = await this.query(() =>
      this.db.client.conversation.findUnique({ where: { id } }),
    );
    return row === null ? null : toConversation(row);
  }

  async findOnContext(
    contextType: ChatContextType,
    contextId: string,
    role: ChatRole,
    userId: string,
  ): Promise<Conversation | null> {
    const row = await this.query(() =>
      this.db.client.conversation.findFirst({
        where: {
          contextType,
          contextId,
          ...(role === 'buyer' ? { buyerId: userId } : { sellerId: userId }),
        },
      }),
    );
    return row === null ? null : toConversation(row);
  }

  /** Outside a transaction only: the unique violation of a parallel open is caught here. */
  async create(conversation: NewConversation): Promise<Conversation | null> {
    try {
      return toConversation(
        await this.db.client.conversation.create({ data: conversation }),
      );
    } catch (error) {
      const { mapped, constraint } = violatedConstraint(error);
      if (constraint === PAIR_KEY) return null;
      throw mapped;
    }
  }

  async lockForWrite(id: string): Promise<Conversation | null> {
    await this.query(
      () => this.db.client.$queryRaw`
        SELECT "id" FROM "conversations" WHERE "id" = ${id}::uuid FOR UPDATE`,
    );
    return this.findById(id);
  }

  async touch(id: string, lastMessageAt: Date): Promise<void> {
    await this.query(() =>
      this.db.client.conversation.update({
        where: { id },
        data: { lastMessageAt },
      }),
    );
  }

  async listFor(
    userId: string,
    page: PageRequest,
  ): Promise<Page<Conversation>> {
    const { cursor } = page;
    const rows = await this.query(() =>
      this.db.client.conversation.findMany({
        where: {
          AND: [
            { OR: [{ buyerId: userId }, { sellerId: userId }] },
            { lastMessageAt: { not: null } },
            cursor === null
              ? {}
              : {
                  lastMessageAt: { lte: cursor.createdAt },
                  OR: [
                    { lastMessageAt: { lt: cursor.createdAt } },
                    { lastMessageAt: cursor.createdAt, id: { lt: cursor.id } },
                  ],
                },
          ],
        },
        orderBy: [{ lastMessageAt: 'desc' }, { id: 'desc' }],
        take: page.limit + 1,
      }),
    );
    const items = rows.slice(0, page.limit).map(toConversation);
    const last = items.at(-1);
    return {
      items,
      nextCursor:
        rows.length > page.limit && last?.lastMessageAt
          ? { createdAt: last.lastMessageAt, id: last.id }
          : null,
    };
  }

  async listOnContext(
    userId: string,
    context: Readonly<{ contextType: ChatContextType; contextId: string }>,
    page: PageRequest,
  ): Promise<Page<Conversation>> {
    const rows = await this.query(() =>
      this.db.client.conversation.findMany({
        where: {
          contextType: context.contextType,
          contextId: context.contextId,
          AND: [
            { OR: [{ buyerId: userId }, { sellerId: userId }] },
            keysetAfter(page.cursor),
          ],
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      }),
    );
    return toPage(rows.map(toConversation), page.limit);
  }

  async between(userId: string, otherId: string): Promise<Conversation[]> {
    const rows = await this.query(() =>
      this.db.client.conversation.findMany({
        where: {
          OR: [
            { buyerId: userId, sellerId: otherId },
            { buyerId: otherId, sellerId: userId },
          ],
        },
      }),
    );
    return rows.map(toConversation);
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
