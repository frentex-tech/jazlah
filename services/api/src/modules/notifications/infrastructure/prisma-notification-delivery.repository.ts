import { selectNotificationCopy } from '../domain/select-notification-copy';
import { notificationTargetOf } from '../domain/notification-target-of';
import { toCampaignLink } from './campaign.mapper';
import type { NotificationDraft } from '../domain/notification-draft.type';
import { Inject, Injectable } from '@nestjs/common';
import { smsConfig } from '@config/sms.config';
import type { SmsConfig } from '@config/sms-config.type';
import { DbContext } from '@infra/database/db-context';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { UsersService } from '@modules/users';
import { CustomerProfilesService } from '@modules/customers';
import type { NotificationDeliveryRepository } from '../domain/ports/notification-delivery.repository.port';
import type { DeliveryAttempt } from '../domain/delivery-attempt.type';
import type { DeliveryOutcome } from '../domain/delivery-outcome.type';

/** Owns notification tables; other domains are reached only through exported services. */
@Injectable()
export class PrismaNotificationDeliveryRepository implements NotificationDeliveryRepository {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly users: UsersService,
    private readonly profiles: CustomerProfilesService,
    @Inject(smsConfig.KEY) private readonly sms: SmsConfig,
  ) {}
  async save(draft: NotificationDraft): Promise<void> {
    const { eventId, userId, target, kind, ar, en } = draft;
    const notification = await this.db.client.notification.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: {
        eventId,
        userId,
        type: kind,
        templateVersion: 1,
        titleAr: ar.title,
        bodyAr: ar.body,
        titleEn: en.title,
        bodyEn: en.body,
        orderId: target.route === 'order' ? target.id : null,
        charitySacrificeId: target.route === 'charity' ? target.id : null,
        campaignId: target.route === 'campaign' ? target.id : null,
        occasionRequestId: target.route === 'occasion' ? target.id : null,
        feedListingId: target.route === 'feed_listing' ? target.id : null,
        feedBuyRequestId:
          target.route === 'feed_buy_request' ? target.id : null,
        feedSellerApplicationId:
          target.route === 'feed_seller' ? target.id : null,
        feedUserId: target.route === 'feed' ? target.id : null,
        reservedAnimalId: target.route === 'animal' ? target.id : null,
        visitBookingId: target.route === 'visit' ? target.id : null,
        conversationId: target.conversationId ?? null,
      },
      update: {},
    });
    const devices = await this.db.client.device.findMany({ where: { userId } });
    await this.db.client.notificationDelivery.createMany({
      data: [
        ...devices.map((device) => ({
          notificationId: notification.id,
          channel: 'push',
          destination: device.id,
        })),
        ...(draft.sms
          ? [
              {
                notificationId: notification.id,
                channel: 'sms',
                destination: 'sms',
              },
            ]
          : []),
      ],
      skipDuplicates: true,
    });
  }
  async due(): Promise<readonly string[]> {
    const now = new Date();
    const rows = await this.db.client.notificationDelivery.findMany({
      where: {
        OR: [
          { status: 'pending', nextAttemptAt: { lte: now } },
          { status: 'sending', leaseUntil: { lte: now } },
        ],
      },
      take: 100,
      orderBy: { nextAttemptAt: 'asc' },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }
  claim(id: string): Promise<DeliveryAttempt | null> {
    return this.transactions.run(async () => {
      let row = await this.db.client.notificationDelivery.findUnique({
        where: { id },
        include: {
          notification: {
            include: {
              campaign: { select: { linkKind: true, linkId: true } },
            },
          },
        },
      });
      if (row === null) return null;
      const userId = row.notification.userId;
      const user = await this.users.lockForWrite(userId);
      row = await this.db.client.notificationDelivery.findUnique({
        where: { id },
        include: {
          notification: {
            include: {
              campaign: { select: { linkKind: true, linkId: true } },
            },
          },
        },
      });
      if (row === null) return null;
      const now = new Date();
      const leaseUntil = new Date(
        now.getTime() +
          Math.max(
            60_000,
            this.sms.providers.length * this.sms.providerTimeoutMs + 30_000,
          ),
      );
      const changed = await this.db.client.notificationDelivery.updateMany({
        where: {
          id,
          OR: [
            { status: 'pending', nextAttemptAt: { lte: now } },
            { status: 'sending', leaseUntil: { lte: now } },
          ],
        },
        data: { status: 'sending', attempts: { increment: 1 }, leaseUntil },
      });
      if (changed.count !== 1) return null;
      const device =
        row.channel === 'push'
          ? await this.db.client.device.findFirst({
              where: { id: row.destination, userId },
            })
          : null;
      if (
        user === null ||
        user.disabledAt !== null ||
        (row.channel === 'push' && device === null) ||
        row.attempts >= 5
      ) {
        await this.db.client.notificationDelivery.updateMany({
          where: { id, leaseUntil },
          data: {
            status: 'failed',
            failureReason:
              row.attempts >= 5
                ? 'attempts-exhausted'
                : 'destination-unavailable',
            leaseUntil: null,
          },
        });
        return null;
      }
      const profile = await this.profiles.profileOf(userId);
      const copy = selectNotificationCopy(
        profile.preferredLanguage,
        { title: row.notification.titleAr, body: row.notification.bodyAr },
        { title: row.notification.titleEn, body: row.notification.bodyEn },
      );
      return {
        id,
        userId,
        deviceId: device?.id ?? '',
        leaseUntil,
        attempts: row.attempts + 1,
        channel: row.channel,
        destination: device?.token ?? user.phone,
        title: copy.title,
        body: copy.body,
        target: notificationTargetOf(
          row.notification,
          toCampaignLink(
            row.notification.campaign?.linkKind ?? null,
            row.notification.campaign?.linkId ?? null,
          ),
        ),
        notificationId: row.notification.id,
      };
    });
  }
  async finish(
    attempt: DeliveryAttempt,
    outcome: DeliveryOutcome,
  ): Promise<void> {
    await this.db.client.notificationDelivery.updateMany({
      where: {
        id: attempt.id,
        status: 'sending',
        leaseUntil: attempt.leaseUntil,
      },
      data: {
        status: outcome.status,
        failureReason: outcome.reason,
        messageId: outcome.messageId,
        nextAttemptAt: outcome.nextAttemptAt,
        leaseUntil: null,
      },
    });
  }
  async removeInvalidDestination(attempt: DeliveryAttempt): Promise<void> {
    await this.db.client.device.deleteMany({
      where: {
        id: attempt.deviceId,
        userId: attempt.userId,
        token: attempt.destination,
      },
    });
  }
  async purge(): Promise<void> {
    const cutoff = new Date(Date.now() - 180 * 24 * 60 * 60 * 1000);
    const batchSize = 1_000;
    for (let batch = 0; batch < 5; batch += 1) {
      const deleted = await this.db.client.$executeRaw`
        WITH expired AS (
          SELECT id FROM notifications
          WHERE created_at < ${cutoff}
          ORDER BY created_at
          LIMIT ${batchSize}
          FOR UPDATE SKIP LOCKED
        )
        DELETE FROM notifications
        USING expired
        WHERE notifications.id = expired.id
      `;
      if (deleted < batchSize) break;
    }
  }
}
