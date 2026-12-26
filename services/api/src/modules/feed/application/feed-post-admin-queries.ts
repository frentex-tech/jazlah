import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedBuyRequestCounts } from '../domain/admin-feed-buy-request-counts.type';
import type { AdminFeedBuyRequestFilter } from '../domain/admin-feed-buy-request-filter.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { AdminFeedListingCounts } from '../domain/admin-feed-listing-counts.type';
import type { AdminFeedListingFilter } from '../domain/admin-feed-listing-filter.type';
import { buyRequestStatusAt } from '../domain/feed-buy-request.state-machine';
import type { FeedNamedUser } from '../domain/feed-named-user.type';
import type { FeedPostAdminRow } from '../domain/feed-post-admin-row.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import {
  FEED_BUY_REQUESTS,
  type FeedBuyRequestRepository,
} from '../domain/ports/feed-buy-request.repository.port';
import {
  FEED_LISTINGS,
  type FeedListingRepository,
} from '../domain/ports/feed-listing.repository.port';
import { FEED_PEOPLE, type FeedPeople } from '../domain/ports/feed-people.port';
import {
  FEED_POST_ADMIN_ROWS,
  type FeedPostAdminRows,
} from '../domain/ports/feed-post-admin-rows.port';
import { FeedListingViews } from './feed-listing-views';

const ONE = { cursor: null, limit: 1 } as const;

/**
 * The admin read models of listings and buy requests (moderation.md §5.3) for moderation
 * (#150): newest first, never `deleted`, statuses as of now (D-7). The seller's and
 * owner's phone and name come from the users and customers modules, `removedBy` from
 * staff names.
 */
@Injectable()
export class FeedPostAdminQueries {
  constructor(
    @Inject(FEED_POST_ADMIN_ROWS) private readonly rows: FeedPostAdminRows,
    @Inject(FEED_LISTINGS)
    private readonly listings: Pick<FeedListingRepository, 'findByIds'>,
    @Inject(FEED_BUY_REQUESTS)
    private readonly requests: Pick<FeedBuyRequestRepository, 'findMany'>,
    @Inject(FeedListingViews)
    private readonly views: Pick<FeedListingViews, 'of'>,
    @Inject(FEED_PEOPLE) private readonly people: FeedPeople,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async listListings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedListing>> {
    const found = await this.rows.listings(filter, page, this.clock.now());
    return {
      items: await this.toListings(found.items),
      nextCursor: found.nextCursor,
    };
  }

  /** Per tab and status, whatever the filters. */
  async countListings(): Promise<AdminFeedListingCounts> {
    const [counts, removedOrBanned] = await Promise.all([
      this.rows.listingCounts(this.clock.now()),
      this.rows.removedOrBannedCount(),
    ]);
    const of = (status: string) => counts.get(status) ?? 0;
    return {
      published: of('active') + of('paused') + of('expired'),
      removedOrBanned,
      active: of('active'),
      paused: of('paused'),
      expired: of('expired'),
      removed: of('removed'),
    };
  }

  /** Null for none and for a `deleted` listing. */
  async findListing(id: string): Promise<AdminFeedListing | null> {
    const found = await this.rows.listings(
      { ids: [id] },
      ONE,
      this.clock.now(),
    );
    return (await this.toListings(found.items))[0] ?? null;
  }

  async listBuyRequests(
    filter: AdminFeedBuyRequestFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedBuyRequest>> {
    const qOwnerIds =
      filter.q === undefined ? [] : await this.people.named(filter.q);
    const found = await this.rows.buyRequests(
      filter,
      qOwnerIds,
      page,
      this.clock.now(),
    );
    return {
      items: await this.toBuyRequests(found.items),
      nextCursor: found.nextCursor,
    };
  }

  /** Per status, whatever the filters. */
  async countBuyRequests(): Promise<AdminFeedBuyRequestCounts> {
    const counts = await this.rows.buyRequestCounts(this.clock.now());
    const of = (status: string) => counts.get(status) ?? 0;
    return {
      open: of('open'),
      closed: of('closed'),
      expired: of('expired'),
      removed: of('removed'),
    };
  }

  async findBuyRequest(id: string): Promise<AdminFeedBuyRequest | null> {
    const found = await this.rows.buyRequests(
      { ids: [id] },
      [],
      ONE,
      this.clock.now(),
    );
    return (await this.toBuyRequests(found.items))[0] ?? null;
  }

  /** The listings and buy requests whose free-text city is exactly `city` (the reports list's filter). */
  postsInCity(city: string): Promise<readonly FeedPostRef[]> {
    return this.rows.postsInCity(city);
  }

  private async toListings(
    rows: readonly FeedPostAdminRow[],
  ): Promise<AdminFeedListing[]> {
    const listings = await this.listings.findByIds(rows.map((row) => row.id));
    const [views, contacts, staff] = await Promise.all([
      this.views.of(listings),
      this.people.contactsOf(listings.map((listing) => listing.sellerId)),
      this.removersOf(rows),
    ]);
    const byId = new Map(views.map((view) => [view.listing.id, view]));
    return rows.flatMap((row) => {
      const view = byId.get(row.id);
      if (view === undefined || view.status === 'deleted') return [];
      const { listing } = view;
      return [
        {
          id: listing.id,
          type: {
            id: listing.type.id,
            code: listing.type.code,
            name: listing.type.name,
          },
          title: listing.title,
          description: listing.description,
          quantity: listing.quantity,
          minOrderQuantity: listing.minOrderQuantity,
          unit: listing.unit,
          unitWeightKg: listing.unitWeightKg,
          priceHalalasPerUnit: listing.priceHalalasPerUnit,
          pricePerKgHalalas: view.pricePerKgHalalas,
          city: listing.city,
          images: view.images,
          deliveryAvailable: listing.deliveryAvailable,
          deliveryNotes: listing.deliveryNotes,
          status: view.status,
          expiresAt: listing.expiresAt,
          seller: {
            id: listing.sellerId,
            name: listing.seller.name,
            city: listing.seller.city,
            sellerSince: listing.seller.sellerSince,
            phone: contacts.get(listing.sellerId)?.phone ?? null,
          },
          ...removalOf(row, listing, staff),
          createdAt: listing.createdAt,
          updatedAt: listing.updatedAt,
        },
      ];
    });
  }

  private async toBuyRequests(
    rows: readonly FeedPostAdminRow[],
  ): Promise<AdminFeedBuyRequest[]> {
    const now = this.clock.now();
    const requests = await this.requests.findMany(rows.map((row) => row.id));
    const [contacts, staff] = await Promise.all([
      this.people.contactsOf(requests.map((request) => request.requesterId)),
      this.removersOf(rows),
    ]);
    const byId = new Map(requests.map((request) => [request.id, request]));
    return rows.flatMap((row) => {
      const request = byId.get(row.id);
      if (request === undefined) return [];
      const contact = contacts.get(request.requesterId);
      return [
        {
          id: request.id,
          type: request.type,
          quantity: request.quantity,
          unit: request.unit,
          unitWeightKg: request.unitWeightKg,
          budgetHalalasPerUnit: request.budgetHalalasPerUnit,
          city: request.city,
          neededBy: request.neededBy,
          notes: request.notes,
          status: buyRequestStatusAt(request, now),
          expiresAt: request.expiresAt,
          responsesCount: request.responsesCount,
          owner: {
            id: request.requesterId,
            name: contact?.name ?? null,
            phone: contact?.phone ?? null,
          },
          ...removalOf(row, request, staff),
          createdAt: request.createdAt,
        },
      ];
    });
  }

  private removersOf(
    rows: readonly FeedPostAdminRow[],
  ): Promise<ReadonlyMap<string, string>> {
    const ids = rows.flatMap((row) =>
      row.removedBy === null ? [] : [row.removedBy],
    );
    return ids.length === 0
      ? Promise.resolve(new Map())
      : this.people.staffNamesOf(ids);
  }
}

function removalOf(
  row: FeedPostAdminRow,
  post: Readonly<{
    removedReasonCode: string | null;
    removedNote: string | null;
  }>,
  staff: ReadonlyMap<string, string>,
): {
  removedAt: Date | null;
  removedReasonCode: string | null;
  removedNote: string | null;
  removedBy: FeedNamedUser | null;
} {
  return {
    removedAt: row.removedAt,
    removedReasonCode: post.removedReasonCode,
    removedNote: post.removedNote,
    removedBy:
      row.removedBy === null
        ? null
        : { id: row.removedBy, name: staff.get(row.removedBy) ?? null },
  };
}
