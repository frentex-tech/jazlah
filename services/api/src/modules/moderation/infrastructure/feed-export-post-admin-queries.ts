import { Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { FeedPostAdminQueries as FeedAdminQueries } from '@modules/feed';
import { UsersService } from '@modules/users';
import type { AdminFeedBuyRequest } from '../domain/admin-feed-buy-request.type';
import type { AdminFeedBuyRequestCounts } from '../domain/admin-feed-buy-request-counts.type';
import type { AdminFeedBuyRequestFilter } from '../domain/admin-feed-buy-request-filter.type';
import type { AdminFeedListing } from '../domain/admin-feed-listing.type';
import type { AdminFeedListingCounts } from '../domain/admin-feed-listing-counts.type';
import type { AdminFeedListingFilter } from '../domain/admin-feed-listing-filter.type';
import type { FeedPostRef } from '../domain/feed-post-ref.type';
import type { FeedPostAdminQueries } from '../domain/ports/feed-post-admin-queries.port';

/**
 * `FeedPostAdminQueries` on feed's exported service (feed never imports moderation), with
 * each seller's or owner's `feedBanned` from users.
 */
@Injectable()
export class FeedExportPostAdminQueries implements FeedPostAdminQueries {
  constructor(
    private readonly feed: FeedAdminQueries,
    private readonly users: UsersService,
  ) {}

  async listListings(
    filter: AdminFeedListingFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedListing>> {
    // TEMP (#150 draft): removedOrBanned and sellerBanned are not applied yet.
    const found = await this.feed.listListings(filter, page);
    return { ...found, items: await this.listings(found.items) };
  }

  async countListings(): Promise<AdminFeedListingCounts> {
    const counts = await this.feed.countListings();
    // TEMP (#150 draft): banned sellers' listings are not counted yet.
    return { ...counts, removedOrBanned: counts.removed };
  }

  async findListing(id: string): Promise<AdminFeedListing | null> {
    const found = await this.feed.findListing(id);
    return found === null ? null : ((await this.listings([found]))[0] ?? null);
  }

  async listBuyRequests(
    filter: AdminFeedBuyRequestFilter,
    page: PageRequest,
  ): Promise<Page<AdminFeedBuyRequest>> {
    // TEMP (#150 draft): ownerBanned is not applied yet.
    const found = await this.feed.listBuyRequests(filter, page);
    return { ...found, items: await this.buyRequests(found.items) };
  }

  countBuyRequests(): Promise<AdminFeedBuyRequestCounts> {
    return this.feed.countBuyRequests();
  }

  async findBuyRequest(id: string): Promise<AdminFeedBuyRequest | null> {
    const found = await this.feed.findBuyRequest(id);
    return found === null
      ? null
      : ((await this.buyRequests([found]))[0] ?? null);
  }

  postsInCity(city: string): Promise<readonly FeedPostRef[]> {
    return this.feed.postsInCity(city);
  }

  private async listings(
    items: Awaited<ReturnType<FeedAdminQueries['listListings']>>['items'],
  ): Promise<AdminFeedListing[]> {
    const banned = await this.banned(items.map((i) => i.seller.id));
    return items.map((i) => ({
      ...i,
      seller: { ...i.seller, feedBanned: banned.has(i.seller.id) },
    }));
  }

  private async buyRequests(
    items: Awaited<ReturnType<FeedAdminQueries['listBuyRequests']>>['items'],
  ): Promise<AdminFeedBuyRequest[]> {
    const banned = await this.banned(items.map((i) => i.owner.id));
    return items.map((i) => ({
      ...i,
      owner: { ...i.owner, feedBanned: banned.has(i.owner.id) },
    }));
  }

  private async banned(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const bans = await this.users.feedBansOf([...new Set(ids)]);
    return new Set(
      [...bans.values()].filter((b) => b.feedBanned).map((b) => b.id),
    );
  }
}
