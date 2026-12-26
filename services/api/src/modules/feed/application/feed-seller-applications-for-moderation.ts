import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminFeedSellerApplication } from '../domain/admin-feed-seller-application.type';
import type { FeedRejectionReason } from '../domain/feed-rejection-reason.type';
import type { FeedSellerApplicationFilter } from '../domain/feed-seller-application-filter.type';
import type { FeedSellerApplicationForDecision } from '../domain/feed-seller-application-for-decision.type';
import type { FeedSellerApplicationRecord } from '../domain/feed-seller-application-record.type';
import type { FeedSellerApplicationStatus } from '../domain/feed-seller-application-status.type';
import { FEED_PEOPLE, type FeedPeople } from '../domain/ports/feed-people.port';
import {
  FEED_SELLER_APPLICATION_DESK,
  type FeedSellerApplicationDesk,
} from '../domain/ports/feed-seller-application-desk.port';
import {
  FEED_SELLERS,
  type FeedSellers,
} from '../domain/ports/feed-sellers.port';
import {
  FEED_SIGNED_DOCUMENTS,
  type FeedSignedDocuments,
} from '../domain/ports/feed-signed-documents.port';

/**
 * Seller applications as moderation's admin desk (#150, moderation.md §5.2) reads and
 * decides them. The document is signed anew on every read. Writes run in the caller's
 * transaction after `lockForWrite`; the caller checks the application is `pending`.
 */
@Injectable()
export class FeedSellerApplicationsForModeration {
  constructor(
    @Inject(FEED_SELLER_APPLICATION_DESK)
    private readonly desk: FeedSellerApplicationDesk,
    @Inject(FEED_PEOPLE) private readonly people: FeedPeople,
    @Inject(FEED_SELLERS)
    private readonly sellers: Pick<FeedSellers, 'sellersAmong'>,
    @Inject(FEED_SIGNED_DOCUMENTS)
    private readonly documents: FeedSignedDocuments,
  ) {}

  /** Without `status`, `pending` first (oldest first), then the rest newest first; with it, that group's order. */
  async list(
    filter: FeedSellerApplicationFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedSellerApplication>> {
    const qUserIds =
      filter.q === undefined ? [] : await this.people.matching(filter.q);
    const found = await this.desk.list(filter, qUserIds, page);
    return {
      items: await this.toAdmin(found.items),
      nextCursor: found.nextCursor,
    };
  }

  async find(id: string): Promise<AdminFeedSellerApplication | null> {
    const found = await this.desk.find(id);
    return found === null ? null : ((await this.toAdmin([found]))[0] ?? null);
  }

  /** Per status, whatever the filters (the tabs and nav badge). */
  counts(): Promise<Record<FeedSellerApplicationStatus, number>> {
    return this.desk.counts();
  }

  /** The application with its row locked (SELECT … FOR UPDATE); null for none. */
  async lockForWrite(
    id: string,
  ): Promise<FeedSellerApplicationForDecision | null> {
    const found = await this.desk.lockForWrite(id);
    if (found === null) return null;
    const contacts = await this.people.contactsOf([found.userId]);
    return {
      id: found.id,
      userId: found.userId,
      status: found.status,
      applicantName: contacts.get(found.userId)?.name ?? null,
    };
  }

  /** A locked `pending` application to `approved` and the applicant's `users.is_feed_seller = true`. */
  approve(
    id: string,
    decision: Readonly<{ actorId: string; at: Date }>,
  ): Promise<void> {
    return this.desk.approve(id, decision);
  }

  /** A locked `pending` application to `rejected` with the reason and note. */
  reject(
    id: string,
    decision: Readonly<{
      reasonCode: FeedRejectionReason;
      note: string | null;
      actorId: string;
      at: Date;
    }>,
  ): Promise<void> {
    return this.desk.reject(id, decision);
  }

  private async toAdmin(
    records: readonly FeedSellerApplicationRecord[],
  ): Promise<AdminFeedSellerApplication[]> {
    const userIds = records.map((record) => record.userId);
    const deciders = records.flatMap((record) =>
      record.decidedBy === null ? [] : [record.decidedBy],
    );
    const [contacts, sellers, documents, staff] = await Promise.all([
      this.people.contactsOf(userIds),
      this.sellers.sellersAmong(userIds),
      this.documents.signedOf(
        records.flatMap((record) =>
          record.documentMediaId === null ? [] : [record.documentMediaId],
        ),
      ),
      deciders.length === 0
        ? new Map<string, string>()
        : this.people.staffNamesOf(deciders),
    ]);
    return records.map((record) => {
      const contact = contacts.get(record.userId);
      return {
        id: record.id,
        status: record.status,
        applicant: {
          id: record.userId,
          name: contact?.name ?? null,
          phone: contact?.phone ?? null,
          isFeedSeller: sellers.has(record.userId),
        },
        businessName: record.businessName,
        crNumber: record.crNumber,
        city: record.city,
        types: record.types,
        notes: record.notes,
        document:
          record.documentMediaId === null
            ? null
            : (documents.get(record.documentMediaId) ?? null),
        createdAt: record.createdAt,
        decidedAt: record.decidedAt,
        decidedBy:
          record.decidedBy === null
            ? null
            : {
                id: record.decidedBy,
                name: staff.get(record.decidedBy) ?? null,
              },
        rejectionReasonCode: record.rejectionReasonCode,
        rejectionNote: record.rejectionNote,
      };
    });
  }
}
