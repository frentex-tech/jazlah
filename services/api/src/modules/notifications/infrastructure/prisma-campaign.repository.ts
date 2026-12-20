import { Injectable } from '@nestjs/common';
import type { CampaignScreen } from '../domain/campaign-screen.type';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { Campaign } from '../domain/campaign.type';
import type { CampaignContent } from '../domain/campaign-content.type';
import type { CampaignStats } from '../domain/campaign-stats.type';
import type { CampaignRepository } from '../domain/ports/campaign.repository.port';
import { toCampaign, toCampaignColumns } from './campaign.mapper';

const SNAPSHOT_CHUNK = 5_000;

/**
 * `CampaignRepository` on `campaigns` and `campaign_recipients`; a batch writes the
 * campaign's rows into `notifications` and `notification_deliveries` (this module's own
 * tables), where the existing relay sends them as push only.
 */
@Injectable()
export class PrismaCampaignRepository implements CampaignRepository {
  constructor(private readonly db: DbContext) {}

  async create(content: CampaignContent): Promise<Campaign> {
    return toCampaign(
      await this.db.client.campaign
        .create({ data: toCampaignColumns(content) })
        .catch(mapPrismaError),
    );
  }

  async find(id: string): Promise<Campaign | null> {
    const row = await this.db.client.campaign
      .findUnique({ where: { id } })
      .catch(mapPrismaError);
    return row === null ? null : toCampaign(row);
  }

  async lockForWrite(id: string): Promise<Campaign | null> {
    await this.db.client
      .$queryRaw`SELECT "id" FROM "campaigns" WHERE "id" = ${id}::uuid FOR UPDATE`.catch(
      mapPrismaError,
    );
    return this.find(id);
  }

  async save(campaign: Campaign): Promise<Campaign> {
    return toCampaign(
      await this.db.client.campaign
        .update({
          where: { id: campaign.id },
          data: {
            ...toCampaignColumns(campaign),
            status: campaign.status,
            scheduledAt: campaign.scheduledAt,
            sentAt: campaign.sentAt,
          },
        })
        .catch(mapPrismaError),
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.client.campaign
      .deleteMany({ where: { id } })
      .catch(mapPrismaError);
  }

  async list(page: PageRequest): Promise<Page<Campaign>> {
    const rows = await this.db.client.campaign
      .findMany({
        where: keysetAfter(page.cursor),
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      })
      .catch(mapPrismaError);
    const result = toPage(rows, page.limit);
    return { ...result, items: result.items.map(toCampaign) };
  }

  async statsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, CampaignStats>> {
    if (ids.length === 0) return new Map();
    const targeted = await this.db.client.campaignRecipient
      .groupBy({
        by: ['campaignId'],
        where: { campaignId: { in: [...ids] } },
        _count: { _all: true },
      })
      .catch(mapPrismaError);
    const reached = await this.db.client.$queryRaw<
      { campaignId: string; sent: number; failed: number; read: number }[]
    >`
        SELECT n."campaign_id"::text AS "campaignId",
               count(*) FILTER (WHERE EXISTS (
                 SELECT 1 FROM "notification_deliveries" d
                 WHERE d."notification_id" = n."id" AND d."status" = 'sent'))::int AS "sent",
               count(*) FILTER (WHERE NOT EXISTS (
                 SELECT 1 FROM "notification_deliveries" d
                 WHERE d."notification_id" = n."id" AND d."status" <> 'failed'))::int AS "failed",
               count(*) FILTER (WHERE n."read_at" IS NOT NULL)::int AS "read"
        FROM "notifications" n
        WHERE n."campaign_id" = ANY(${[...ids]}::uuid[])
        GROUP BY n."campaign_id"`.catch(mapPrismaError);
    const targetedOf = new Map(
      targeted.map((row) => [row.campaignId, row._count._all]),
    );
    const skipped = await this.db.client.campaignRecipient
      .groupBy({
        by: ['campaignId', 'skipReason'],
        where: { campaignId: { in: [...ids] }, status: 'skipped' },
        _count: { _all: true },
      })
      .catch(mapPrismaError);
    const skippedOf = (id: string, reason: string): number =>
      skipped.find((row) => row.campaignId === id && row.skipReason === reason)
        ?._count._all ?? 0;
    const reachedOf = new Map(reached.map((row) => [row.campaignId, row]));
    return new Map(
      ids.map((id) => {
        const row = reachedOf.get(id);
        return [
          id,
          {
            targeted: targetedOf.get(id) ?? 0,
            sent: row?.sent ?? 0,
            failed: row?.failed ?? 0,
            readCount: row?.read ?? 0,
            skipped: {
              dailyCap: skippedOf(id, 'daily_cap'),
              noConsent: skippedOf(id, 'no_consent'),
              unreachable: skippedOf(id, 'unreachable'),
            },
          },
        ];
      }),
    );
  }

  async due(now: Date): Promise<readonly string[]> {
    const rows = await this.db.client.campaign
      .findMany({
        where: {
          OR: [
            { status: 'scheduled', scheduledAt: { lte: now } },
            { status: 'sending' },
          ],
        },
        orderBy: { scheduledAt: 'asc' },
        select: { id: true },
      })
      .catch(mapPrismaError);
    return rows.map((row) => row.id);
  }

  async addRecipients(id: string, userIds: readonly string[]): Promise<void> {
    for (let from = 0; from < userIds.length; from += SNAPSHOT_CHUNK) {
      await this.db.client.campaignRecipient
        .createMany({
          data: userIds
            .slice(from, from + SNAPSHOT_CHUNK)
            .map((userId) => ({ campaignId: id, userId })),
          skipDuplicates: true,
        })
        .catch(mapPrismaError);
    }
  }

  /**
   * Inside the caller's transaction, after the campaign's row lock. A transaction-scoped
   * advisory lock serialises every campaign's batches, so two campaigns cannot both claim
   * a customer's day; the unique index on (user_id, notified_on) is the backstop.
   */
  async deliverBatch(
    campaign: Campaign,
    riyadhDay: string,
    size: number,
    screen: (userIds: readonly string[]) => Promise<CampaignScreen>,
  ): Promise<Readonly<{ deliveryIds: readonly string[]; more: boolean }>> {
    const db = this.db.client;
    const run = <T>(query: Promise<T>): Promise<T> =>
      query.catch(mapPrismaError);
    await run(
      db.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('campaign-delivery'))`,
    );
    const batch = await run(
      db.$queryRaw<{ id: string; userId: string }[]>`
        SELECT "id"::text AS "id", "user_id"::text AS "userId" FROM "campaign_recipients"
        WHERE "campaign_id" = ${campaign.id}::uuid AND "status" = 'pending'
        ORDER BY "id" LIMIT ${size} FOR UPDATE`,
    );
    const batchIds = batch.map((row) => row.id);
    if (batchIds.length > 0) {
      const { reachable, consenting } = await screen(
        batch.map((row) => row.userId),
      );
      await run(db.$executeRaw`
        UPDATE "campaign_recipients" SET "status" = 'skipped', "skip_reason" = 'unreachable'
        WHERE "id" = ANY(${batchIds}::uuid[])
          AND "user_id" <> ALL(${[...reachable]}::uuid[])`);
      await run(db.$executeRaw`
        UPDATE "campaign_recipients" SET "status" = 'skipped', "skip_reason" = 'no_consent'
        WHERE "id" = ANY(${batchIds}::uuid[]) AND "status" = 'pending'
          AND "user_id" <> ALL(${[...consenting]}::uuid[])`);
      await run(db.$executeRaw`
        UPDATE "campaign_recipients" r SET "status" = 'skipped', "skip_reason" = 'daily_cap'
        WHERE r."id" = ANY(${batchIds}::uuid[]) AND r."status" = 'pending' AND EXISTS (
          SELECT 1 FROM "campaign_recipients" o
          WHERE o."user_id" = r."user_id" AND o."notified_on" = ${riyadhDay}::date)`);
      const notified = await run(
        db.$queryRaw<{ userId: string }[]>`
          UPDATE "campaign_recipients"
          SET "status" = 'notified', "notified_on" = ${riyadhDay}::date
          WHERE "id" = ANY(${batchIds}::uuid[]) AND "status" = 'pending'
          RETURNING "user_id"::text AS "userId"`,
      );
      const userIds = notified.map((row) => row.userId);
      if (userIds.length > 0) {
        await run(db.$executeRaw`
          INSERT INTO "notifications" ("event_id", "user_id", "type", "template_version",
            "title_ar", "title_en", "body_ar", "body_en", "campaign_id")
          SELECT ${campaign.id}::uuid, u, 'campaign', 1, ${campaign.titleAr},
            ${campaign.titleEn}, ${campaign.bodyAr}, ${campaign.bodyEn}, ${campaign.id}::uuid
          FROM unnest(${userIds}::uuid[]) AS u
          ON CONFLICT ("event_id", "user_id") DO NOTHING`);
        const deliveries = await run(
          db.$queryRaw<{ id: string }[]>`
            INSERT INTO "notification_deliveries" ("notification_id", "channel", "destination")
            SELECT n."id", 'push', d."id"::text
            FROM "notifications" n JOIN "devices" d ON d."user_id" = n."user_id"
            WHERE n."campaign_id" = ${campaign.id}::uuid
              AND n."user_id" = ANY(${userIds}::uuid[])
            ON CONFLICT ("notification_id", "channel", "destination") DO NOTHING
            RETURNING "id"::text AS "id"`,
        );
        return {
          deliveryIds: deliveries.map((row) => row.id),
          more: batchIds.length === size,
        };
      }
    }
    return { deliveryIds: [], more: batchIds.length === size };
  }
}
