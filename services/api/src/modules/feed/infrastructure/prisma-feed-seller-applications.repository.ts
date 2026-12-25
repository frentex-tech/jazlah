import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { NewFeedSellerApplication } from '../domain/new-feed-seller-application.type';
import type { FeedSellerApplicationsRepository } from '../domain/ports/feed-seller-applications.repository.port';
import { FEED_SELLER_APPLICATION_INCLUDE } from './feed-seller-application-include.constants';
import { FeedSellerApplicationMapper } from './feed-seller-application.mapper';

/** `FeedSellerApplicationsRepository` on `feed_seller_applications` and `feed_seller_application_types`. */
@Injectable()
export class PrismaFeedSellerApplicationsRepository implements FeedSellerApplicationsRepository {
  constructor(private readonly db: DbContext) {}

  async latestOf(userId: string): Promise<FeedSellerApplication | null> {
    const row = await this.query(() =>
      this.db.client.feedSellerApplication.findFirst({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: FEED_SELLER_APPLICATION_INCLUDE,
      }),
    );
    return row === null ? null : FeedSellerApplicationMapper.toApplication(row);
  }

  // skipDuplicates: a second pending one hits the partial unique index and writes nothing.
  async createPending(
    application: NewFeedSellerApplication,
  ): Promise<FeedSellerApplication | null> {
    const [created] = await this.query(() =>
      this.db.client.feedSellerApplication.createManyAndReturn({
        data: [
          {
            userId: application.userId,
            businessName: application.businessName,
            crNumber: application.crNumber,
            city: application.city,
            documentMediaId: application.documentMediaId,
            notes: application.notes,
          },
        ],
        skipDuplicates: true,
        select: { id: true },
      }),
    );
    if (created === undefined) return null;
    await this.query(() =>
      this.db.client.feedSellerApplicationType.createMany({
        data: application.typeIds.map((typeId) => ({
          applicationId: created.id,
          typeId,
        })),
      }),
    );
    const row = await this.query(() =>
      this.db.client.feedSellerApplication.findUnique({
        where: { id: created.id },
        include: FEED_SELLER_APPLICATION_INCLUDE,
      }),
    );
    if (row === null) throw new Error(`Application ${created.id} vanished`);
    return FeedSellerApplicationMapper.toApplication(row);
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
