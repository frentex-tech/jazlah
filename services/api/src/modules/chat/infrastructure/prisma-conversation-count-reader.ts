import { Injectable } from '@nestjs/common';
import type { ConversationContextRef } from '@common/conversation-context/conversation-context.port';
import type { ConversationCountReader } from '@common/conversation-context/conversation-count-reader.port';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';

/**
 * `ConversationCountReader` (feed's «N محادثات») on `conversations`: per context, the
 * conversations with at least one message, blocked ones included (chat.md §4).
 */
@Injectable()
export class PrismaConversationCountReader implements ConversationCountReader {
  constructor(private readonly db: DbContext) {}

  async countByContexts(
    refs: readonly ConversationContextRef[],
  ): Promise<Map<string, number>> {
    if (refs.length === 0) return new Map();
    try {
      const groups = await this.db.client.conversation.groupBy({
        by: ['contextType', 'contextId'],
        where: {
          lastMessageAt: { not: null },
          OR: refs.map(({ contextType, contextId }) => ({
            contextType,
            contextId,
          })),
        },
        _count: { _all: true },
      });
      return new Map(
        groups.map((group) => [
          `${group.contextType}:${group.contextId}`,
          group._count._all,
        ]),
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
