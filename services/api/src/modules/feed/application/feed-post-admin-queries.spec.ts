import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { FixedFeedPeople } from '../domain/fakes/fixed-feed-people.fake';
import { FixedFeedPostAdminRows } from '../domain/fakes/fixed-feed-post-admin-rows.fake';
import {
  feedBuyRequestFixture,
  InMemoryFeedBuyRequests,
} from '../domain/fakes/in-memory-feed-buy-requests.fake';
import { InMemoryFeedListingImages } from '../domain/fakes/in-memory-feed-listing-images.fake';
import {
  feedListingFixture,
  InMemoryFeedListings,
} from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedPostAdminRow } from '../domain/feed-post-admin-row.type';
import { FeedListingViews } from './feed-listing-views';
import { FeedPostAdminQueries } from './feed-post-admin-queries';

const NOW = new Date('2026-12-26T09:00:00.000Z');
const ADMIN = 'admin-1';
const REMOVED_AT = new Date('2026-12-26T08:00:00.000Z');
const ID = (n: number) => `00000000-0000-4000-8000-00000000a00${n}`;

const LIVE = feedListingFixture({ id: ID(1) });
const LAPSED = feedListingFixture({
  id: ID(2),
  status: 'paused',
  expiresAt: NOW,
});
const REMOVED = feedListingFixture({
  id: ID(3),
  status: 'removed',
  removedReasonCode: 'misleading',
  removedNote: 'السعر',
});
const DELETED = feedListingFixture({ id: ID(4), status: 'deleted' });
const REQUEST = feedBuyRequestFixture({ expiresAt: NOW });

const row = (
  id: string,
  removedBy: string | null = null,
): FeedPostAdminRow => ({
  id,
  createdAt: NOW,
  removedAt: removedBy === null ? null : REMOVED_AT,
  removedBy,
});

function setUp(counts: ReadonlyMap<string, number> = new Map()) {
  const clock = new FixedClock(NOW);
  const rows = new FixedFeedPostAdminRows(
    [row(LIVE.id), row(LAPSED.id), row(REMOVED.id, ADMIN), row(DELETED.id)],
    [row(REQUEST.id)],
    counts,
  );
  const people = new FixedFeedPeople(
    new Map([
      [LIVE.sellerId, { name: 'سلطان', phone: '+966500000001' }],
      [REQUEST.requesterId, { name: 'منصور الحربي', phone: '+966500000002' }],
    ]),
    new Map([[ADMIN, 'عبدالرحمن']]),
    ['buyer-1'],
  );
  const queries = new FeedPostAdminQueries(
    rows,
    new InMemoryFeedListings([LIVE, LAPSED, REMOVED, DELETED]),
    new InMemoryFeedBuyRequests([REQUEST]),
    new FeedListingViews(
      new InMemoryFeedListingImages(),
      clock,
      new InMemoryFeedSellers(),
    ),
    people,
    clock,
  );
  return { queries, rows, people };
}

describe('FeedPostAdminQueries', () => {
  it('lists listings in the rows order, statuses as of now, deleted left out', async () => {
    const page = await setUp().queries.listListings(
      {},
      { cursor: null, limit: 20 },
    );

    expect(page.items.map((item) => [item.id, item.status])).toEqual([
      [LIVE.id, 'active'],
      [LAPSED.id, 'expired'],
      [REMOVED.id, 'removed'],
    ]);
  });

  it('carries the seller with phone, the price per kg and the removal with the staff name', async () => {
    const { queries } = setUp();

    const live = await queries.findListing(LIVE.id);
    const removed = await queries.findListing(REMOVED.id);

    expect(live).toMatchObject({
      pricePerKgHalalas: 190,
      seller: {
        id: LIVE.sellerId,
        name: LIVE.seller.name,
        city: LIVE.seller.city,
        sellerSince: LIVE.seller.sellerSince,
        phone: '+966500000001',
      },
      removedAt: null,
      removedBy: null,
    });
    expect(removed).toMatchObject({
      removedAt: REMOVED_AT,
      removedReasonCode: 'misleading',
      removedNote: 'السعر',
      removedBy: { id: ADMIN, name: 'عبدالرحمن' },
    });
  });

  it('finds no deleted or unknown listing', async () => {
    const { queries } = setUp();

    await expect(queries.findListing(DELETED.id)).resolves.toBeNull();
    await expect(queries.findListing(ID(9))).resolves.toBeNull();
  });

  it('counts the tabs: published is active + paused + expired, removedOrBanned from the rows', async () => {
    const { queries, rows } = setUp(
      new Map([
        ['active', 3],
        ['paused', 2],
        ['expired', 1],
        ['removed', 4],
      ]),
    );
    rows.removedOrBanned = 5;

    await expect(queries.countListings()).resolves.toEqual({
      published: 6,
      removedOrBanned: 5,
      active: 3,
      paused: 2,
      expired: 1,
      removed: 4,
    });
  });

  it('answers a buy request with its owner, the status as of now', async () => {
    await expect(setUp().queries.findBuyRequest(REQUEST.id)).resolves.toEqual({
      id: REQUEST.id,
      type: REQUEST.type,
      quantity: 5,
      unit: 'ton',
      unitWeightKg: null,
      budgetHalalasPerUnit: 185000,
      city: REQUEST.city,
      neededBy: null,
      notes: null,
      status: 'expired',
      expiresAt: NOW,
      responsesCount: 0,
      owner: {
        id: REQUEST.requesterId,
        name: 'منصور الحربي',
        phone: '+966500000002',
      },
      removedAt: null,
      removedReasonCode: null,
      removedNote: null,
      removedBy: null,
      createdAt: REQUEST.createdAt,
    });
  });

  it('matches q on the owner name through the people search', async () => {
    const { queries, rows, people } = setUp();

    await queries.listBuyRequests({ q: 'منصور' }, { cursor: null, limit: 20 });
    await queries.listBuyRequests({}, { cursor: null, limit: 20 });

    expect(people.searches).toEqual(['منصور']);
    expect(rows.qOwnerIds).toEqual([['buyer-1'], []]);
  });

  it('counts buy requests per status, a missing one as 0', async () => {
    await expect(
      setUp(new Map([['open', 2]])).queries.countBuyRequests(),
    ).resolves.toEqual({ open: 2, closed: 0, expired: 0, removed: 0 });
  });
});
