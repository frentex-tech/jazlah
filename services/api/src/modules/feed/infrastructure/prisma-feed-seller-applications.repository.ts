import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { FeedSellerApplication } from '../domain/feed-seller-application.type';
import type { NewFeedSellerApplication } from '../domain/new-feed-seller-application.type';
import type { FeedSellerApplicationsRepository } from '../domain/ports/feed-seller-applications.repository.port';

const WITH_TYPES = { types: { include: { type: true } } } as const;

/** `FeedSellerApplicationsRepository` on `feed_seller_applications` and `feed_seller_application_types`. */
@Injectable()
export class PrismaFeedSellerApplicationsRepository implements FeedSellerApplicationsRepository {
  constructor(private readonly db: DbContext) {}

  async latestOf(userId: string): Promise<FeedSellerApplication | null> {
    const row = await this.query(() =>
      this.db.client.feedSellerApplication.findFirst({
        where: { userId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: WITH_TYPES,
      }),
    );
    return row === null ? null : toApplication(row);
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
        include: WITH_TYPES,
      }),
    );
    if (row === null) throw new Error(`Application ${created.id} vanished`);
    return toApplication(row);
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}

type ApplicationRow = Readonly<{
  id: string;
  userId: string;
  businessName: string;
  crNumber: string | null;
  city: string;
  documentMediaId: string | null;
  notes: string | null;
  status: FeedSellerApplication['status'];
  rejectionReasonCode: string | null;
  rejectionNote: string | null;
  createdAt: Date;
  decidedAt: Date | null;
  types: readonly Readonly<{
    type: Readonly<{
      id: string;
      code: string;
      nameAr: string;
      nameEn: string;
      sortOrder: number;
    }>;
  }>[];
}>;

function toApplication(row: ApplicationRow): FeedSellerApplication {
  return {
    id: row.id,
    userId: row.userId,
    businessName: row.businessName,
    crNumber: row.crNumber,
    city: row.city,
    types: row.types
      .map(({ type }) => type)
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.nameAr.localeCompare(b.nameAr, 'ar'),
      )
      .map((type) => ({
        id: type.id,
        code: type.code,
        name: { ar: type.nameAr, en: type.nameEn },
      })),
    documentMediaId: row.documentMediaId,
    notes: row.notes,
    status: row.status,
    rejectionReasonCode: row.rejectionReasonCode,
    rejectionNote: row.rejectionNote,
    createdAt: row.createdAt,
    decidedAt: row.decidedAt,
  };
}
