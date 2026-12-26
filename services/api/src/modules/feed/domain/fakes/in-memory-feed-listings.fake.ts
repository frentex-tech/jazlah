import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { ExpiredFeedListing } from '../expired-feed-listing.type';
import type { FeedListingBrowseQuery } from '../feed-listing-browse-query.type';
import type { FeedListingBrowseRow } from '../feed-listing-browse-row.type';
import type { FeedListingFields } from '../feed-listing-fields.type';
import { feedListingStatusAsOf } from '../feed-listing-status-as-of';
import type { FeedListingStatus } from '../feed-listing-status.type';
import type { FeedListing } from '../feed-listing.type';
import type { FeedListingWrite } from '../feed-listing-write.type';
import type { FeedLocation } from '../feed-location.type';
import type { FeedListingRepository } from '../ports/feed-listing.repository.port';
import type { FeedListingNotice } from '../ports/feed-notices.port';

export const LISTING_TYPE = {
  id: '00000000-0000-4000-8000-0000000f0001',
  code: 'alfalfa',
  name: { ar: 'برسيم', en: 'Alfalfa' },
  isHidden: false,
};

/** A listing for unit tests: active, a bale of 20 kg at 38 SAR, live until 2027-01-24. */
export function feedListingFixture(
  overrides: Partial<FeedListing> = {},
): FeedListing {
  return {
    id: '00000000-0000-4000-8000-00000000a001',
    sellerId: 'seller-1',
    type: LISTING_TYPE,
    title: 'برسيم حجازي درجة أولى',
    description: null,
    quantity: 120,
    minOrderQuantity: 10,
    unit: 'bale',
    unitWeightKg: 20,
    priceHalalasPerUnit: 3800,
    city: 'الخرج',
    latitude: 24.1556,
    longitude: 47.3346,
    imageMediaIds: ['00000000-0000-4000-8000-0000000c0001'],
    deliveryAvailable: true,
    deliveryNotes: 'داخل الخرج',
    status: 'active',
    expiresAt: new Date('2027-01-24T09:00:00.000Z'),
    viewsCount: 0,
    removedReasonCode: null,
    removedNote: null,
    seller: {
      active: true,
      banned: false,
      name: 'مؤسسة الواحة للأعلاف',
      city: 'الخرج',
      sellerSince: new Date('2026-03-14T10:12:00.000Z'),
    },
    createdAt: new Date('2026-12-25T09:00:00.000Z'),
    updatedAt: new Date('2026-12-25T09:00:00.000Z'),
    ...overrides,
  };
}

/** Metres between two points on a flat earth: enough to order test listings. */
function flatMeters(a: FeedLocation, b: FeedLocation): number {
  return (
    Math.hypot(a.latitude - b.latitude, a.longitude - b.longitude) * 111_000
  );
}

type Sortable = { sortValue: string | number; id: string };

/** FeedListingRepository in memory (unit tests only); `locks` records what was locked, `views` the counted views. */
export class InMemoryFeedListings implements FeedListingRepository {
  readonly rows = new Map<string, FeedListing>();
  readonly types = new Map<string, { id: string; isHidden: boolean }>([
    [LISTING_TYPE.id, LISTING_TYPE],
  ]);
  readonly noticeFor = new Map<string, Date>();
  readonly locks: string[] = [];
  readonly views: string[] = [];
  private next = 1;

  constructor(listings: readonly FeedListing[] = []) {
    for (const listing of listings) this.rows.set(listing.id, listing);
  }

  findType(typeId: string): Promise<{ id: string; isHidden: boolean } | null> {
    return Promise.resolve(this.types.get(typeId) ?? null);
  }

  findById(id: string): Promise<FeedListing | null> {
    return Promise.resolve(this.rows.get(id) ?? null);
  }

  findByIds(ids: readonly string[]): Promise<FeedListing[]> {
    return Promise.resolve(
      ids.flatMap((id) => {
        const row = this.rows.get(id);
        return row === undefined ? [] : [row];
      }),
    );
  }

  lockForWrite(id: string): Promise<FeedListing | null> {
    this.locks.push(`listing:${id}`);
    return this.findById(id);
  }

  lockSeller(sellerId: string): Promise<void> {
    this.locks.push(`seller:${sellerId}`);
    return Promise.resolve();
  }

  countLive(sellerId: string, now: Date, exceptId?: string): Promise<number> {
    return Promise.resolve(
      [...this.rows.values()].filter(
        (row) =>
          row.sellerId === sellerId &&
          row.id !== exceptId &&
          (row.status === 'active' || row.status === 'paused') &&
          row.expiresAt > now,
      ).length,
    );
  }

  mediaInUse(
    mediaIds: readonly string[],
    listingId: string | null,
  ): Promise<string[]> {
    return Promise.resolve(
      [...this.rows.values()]
        .filter((row) => row.id !== listingId)
        .flatMap((row) => row.imageMediaIds)
        .filter((id) => mediaIds.includes(id)),
    );
  }

  create(
    sellerId: string,
    fields: FeedListingFields,
    expiresAt: Date,
  ): Promise<string> {
    const id = `00000000-0000-4000-8000-${String(this.next++).padStart(12, '0')}`;
    const { typeId, ...rest } = fields;
    this.rows.set(
      id,
      feedListingFixture({
        ...rest,
        id,
        sellerId,
        type: {
          ...LISTING_TYPE,
          id: typeId,
          isHidden: this.types.get(typeId)?.isHidden ?? false,
        },
        expiresAt,
      }),
    );
    return Promise.resolve(id);
  }

  update(id: string, write: FeedListingWrite): Promise<void> {
    const row = this.rows.get(id);
    if (row === undefined) return Promise.reject(new Error(`No ${id}`));
    const { typeId, deletedAt, ...rest } = write;
    void deletedAt;
    this.rows.set(id, {
      ...row,
      ...rest,
      ...(typeId === undefined ? {} : { type: { ...row.type, id: typeId } }),
    });
    return Promise.resolve();
  }

  listMine(
    sellerId: string,
    status: Exclude<FeedListingStatus, 'deleted'> | undefined,
    page: PageRequest,
    now: Date,
  ): Promise<Page<FeedListing>> {
    return Promise.resolve(
      keysetPage(
        [...this.rows.values()].filter((row) => {
          const asOf = feedListingStatusAsOf(row, now);
          return (
            row.sellerId === sellerId &&
            (status === undefined ? asOf !== 'deleted' : asOf === status)
          );
        }),
        page,
      ),
    );
  }

  browse(
    query: FeedListingBrowseQuery,
    now: Date,
  ): Promise<{ rows: FeedListingBrowseRow[]; totalCount: number }> {
    const { near, after } = query;
    const matches = [...this.rows.values()]
      .filter(
        (row) =>
          feedListingStatusAsOf(row, now) === 'active' &&
          row.seller.active &&
          !(query.hiddenUserIds ?? []).includes(row.sellerId) &&
          (query.typeId === undefined || row.type.id === query.typeId) &&
          (query.city === undefined || row.city === query.city) &&
          (query.priceMin === undefined ||
            row.priceHalalasPerUnit >= query.priceMin) &&
          (query.priceMax === undefined ||
            row.priceHalalasPerUnit <= query.priceMax) &&
          (query.deliveryAvailable !== true || row.deliveryAvailable) &&
          (query.q === undefined || row.title.includes(query.q)),
      )
      .map((listing) => {
        const distanceMeters =
          near === undefined ? null : flatMeters(listing, near);
        const sortValue: string | number =
          query.sort === 'newest'
            ? listing.createdAt.toISOString()
            : query.sort === 'nearest'
              ? (distanceMeters ?? 0)
              : listing.priceHalalasPerUnit;
        return { listing, distanceMeters, sortValue, id: listing.id };
      });
    const desc = query.sort === 'newest' || query.sort === 'price_desc';
    const compare = (a: Sortable, b: Sortable): number => {
      const order =
        a.sortValue < b.sortValue ? -1 : a.sortValue > b.sortValue ? 1 : 0;
      const tie = a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
      return (desc ? -1 : 1) * (order || tie);
    };
    const sorted = matches
      .sort(compare)
      .filter((row) => after === null || compare(row, after) > 0);
    return Promise.resolve({
      rows: sorted
        .slice(0, query.limit + 1)
        .map(({ listing, distanceMeters, sortValue }) => ({
          listing,
          distanceMeters,
          sortValue,
        })),
      totalCount: matches.length,
    });
  }

  distanceTo(id: string, near: FeedLocation): Promise<number | null> {
    const row = this.rows.get(id);
    return Promise.resolve(row === undefined ? null : flatMeters(row, near));
  }

  addView(id: string): Promise<void> {
    this.views.push(id);
    return Promise.resolve();
  }

  expireDue(now: Date, limit: number): Promise<ExpiredFeedListing[]> {
    const due = [...this.rows.values()]
      .filter(
        (row) =>
          (row.status === 'active' || row.status === 'paused') &&
          row.expiresAt <= now,
      )
      .slice(0, limit);
    for (const row of due) this.rows.set(row.id, { ...row, status: 'expired' });
    return Promise.resolve(
      due.map((row) => ({
        listingId: row.id,
        sellerId: row.sellerId,
        title: row.title,
        expiresAt: row.expiresAt,
        wasActive: row.status === 'active',
      })),
    );
  }

  claimExpiringSoon(
    now: Date,
    hours: number,
    limit: number,
  ): Promise<FeedListingNotice[]> {
    const due = [...this.rows.values()]
      .filter(
        (row) =>
          row.status === 'active' &&
          row.expiresAt > now &&
          row.expiresAt.getTime() - hours * 3_600_000 <= now.getTime() &&
          this.noticeFor.get(row.id)?.getTime() !== row.expiresAt.getTime(),
      )
      .slice(0, limit);
    for (const row of due) this.noticeFor.set(row.id, row.expiresAt);
    return Promise.resolve(
      due.map((row) => ({
        listingId: row.id,
        sellerId: row.sellerId,
        title: row.title,
        expiresAt: row.expiresAt,
      })),
    );
  }
}
