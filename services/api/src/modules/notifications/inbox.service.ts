import { mapPrismaError } from '@infra/database/map-prisma-error';
import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { UsersService } from '@modules/users';
import { assertNotificationUser } from './assert-notification-user';
import { notificationTargetOf } from './domain/notification-target-of';
import { toCampaignLink } from './infrastructure/campaign.mapper';
import type { NotificationPageDto } from './dto/notification-page.dto';
@Injectable()
export class InboxService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly users: UsersService,
  ) {}
  async list(
    userId: string,
    request: PageRequest,
  ): Promise<NotificationPageDto> {
    assertNotificationUser(await this.users.findById(userId));
    const rows = await this.db.client.notification
      .findMany({
        where: { userId, ...keysetAfter(request.cursor) },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: request.limit + 1,
        include: { campaign: { select: { linkKind: true, linkId: true } } },
      })
      .catch(mapPrismaError);
    const page = toPage(rows, request.limit);
    return {
      items: page.items.map((row) => ({
        id: row.id,
        type: row.type,
        titleAr: row.titleAr,
        titleEn: row.titleEn,
        bodyAr: row.bodyAr,
        bodyEn: row.bodyEn,
        data: notificationTargetOf(
          row,
          toCampaignLink(
            row.campaign?.linkKind ?? null,
            row.campaign?.linkId ?? null,
          ),
        ),
        readAt: row.readAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
      nextCursor: toNextCursor(page),
    };
  }
  async unreadCount(userId: string): Promise<{ count: number }> {
    assertNotificationUser(await this.users.findById(userId));
    return {
      count: await this.db.client.notification
        .count({
          where: { userId, readAt: null },
        })
        .catch(mapPrismaError),
    };
  }
  async read(userId: string, id?: string): Promise<void> {
    await this.transactions.run(async () => {
      assertNotificationUser(await this.users.lockForWrite(userId));
      if (
        id !== undefined &&
        (await this.db.client.notification.findFirst({
          where: { id, userId },
        })) === null
      )
        throw new AppError(ErrorCode.NOT_FOUND);
      await this.db.client.notification.updateMany({
        where: { userId, ...(id === undefined ? {} : { id }), readAt: null },
        data: { readAt: new Date() },
      });
    });
  }
  async eraseOf(userId: string): Promise<void> {
    await this.db.client.notification.deleteMany({ where: { userId } });
  }
}
