import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { ExpiredFeedListing } from '../expired-feed-listing.type';
import type { FeedListingBrowseQuery } from '../feed-listing-browse-query.type';
import type { FeedListingBrowseRow } from '../feed-listing-browse-row.type';
import type { FeedListingFields } from '../feed-listing-fields.type';
import type { FeedListingStatus } from '../feed-listing-status.type';
import type { FeedListing } from '../feed-listing.type';
import type { FeedListingWrite } from '../feed-listing-write.type';
import type { FeedLocation } from '../feed-location.type';
import type { FeedListingNotice } from './feed-notices.port';

export const FEED_LISTINGS = Symbol('FEED_LISTINGS');

/** The feed listings (`feed_listings`, `feed_listing_images`). Statuses passed in are as of now (D-7). */
export interface FeedListingRepository {
  /** The type with this id and whether it is hidden; null for none. */
  findType(typeId: string): Promise<{ id: string; isHidden: boolean } | null>;
  /** Any status, deleted included; null for none. */
  findById(id: string): Promise<FeedListing | null>;
  /** Any status; missing ids are left out. */
  findByIds(ids: readonly string[]): Promise<FeedListing[]>;
  /** Locks the listing row for this transaction (SELECT … FOR UPDATE), then reads it. */
  lockForWrite(id: string): Promise<FeedListing | null>;
  /** Serialises this seller's limit checks until the transaction ends. */
  lockSeller(sellerId: string): Promise<void>;
  /** The seller's `active` and `paused` listings not expired at `now`, `exceptId` left out. */
  countLive(sellerId: string, now: Date, exceptId?: string): Promise<number>;
  /** Of `mediaIds`, those already in another listing's gallery than `listingId`. */
  mediaInUse(
    mediaIds: readonly string[],
    listingId: string | null,
  ): Promise<string[]>;
  /** A new `active` listing; its id. */
  create(
    sellerId: string,
    fields: FeedListingFields,
    expiresAt: Date,
  ): Promise<string>;
  /** Writes the changes; `imageMediaIds` replaces the gallery. */
  update(id: string, write: FeedListingWrite): Promise<void>;
  /** The seller's listings, newest first; `status` as of `now`, every one but `deleted` without it. */
  listMine(
    sellerId: string,
    status: Exclude<FeedListingStatus, 'deleted'> | undefined,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedListing>>;
  /** Live listings (`active`, not expired at `now`) matching the query: `limit + 1` rows from `after`, and the count of every match. */
  browse(
    query: FeedListingBrowseQuery,
    now: Date,
  ): Promise<{ rows: FeedListingBrowseRow[]; totalCount: number }>;
  /** Metres from `near` to the listing's exact point; null for no listing. */
  distanceTo(id: string, near: FeedLocation): Promise<number | null>;
  /** `viewsCount + 1`. */
  addView(id: string): Promise<void>;
  /** Up to `limit` `active`/`paused` listings past `expiresAt` become `expired` (FOR UPDATE SKIP LOCKED); in the caller's transaction. */
  expireDue(now: Date, limit: number): Promise<ExpiredFeedListing[]>;
  /**
   * Up to `limit` `active` listings with `expiresAt − hours ≤ now < expiresAt` not yet
   * warned for this `expiresAt` get `expiring_notice_for = expires_at` (FOR UPDATE SKIP
   * LOCKED); in the caller's transaction.
   */
  claimExpiringSoon(
    now: Date,
    hours: number,
    limit: number,
  ): Promise<FeedListingNotice[]>;
}
