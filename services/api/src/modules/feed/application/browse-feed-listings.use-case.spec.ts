import { decodeFeedSortCursor } from './decode-feed-sort-cursor';
import { encodeFeedSortCursor } from './encode-feed-sort-cursor';
import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import { BrowseFeedListingsUseCase } from './browse-feed-listings.use-case';
import {
  feedErrorOf,
  feedListingTestKit,
  NOW,
} from './feed-listing-test-kit.fake';

const id = (n: number) => `00000000-0000-4000-8000-00000000a00${n}`;
const NEAR = { latitude: 24.7, longitude: 46.7 };
const LISTINGS: FeedListing[] = [
  feedListingFixture({
    id: id(1),
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
    priceHalalasPerUnit: 3000,
    latitude: 24.9,
    longitude: 46.7,
    imageMediaIds: [],
  }),
  feedListingFixture({
    id: id(2),
    createdAt: new Date('2026-12-21T00:00:00.000Z'),
    priceHalalasPerUnit: 1000,
    latitude: 24.71,
    longitude: 46.7,
    imageMediaIds: [],
  }),
  feedListingFixture({
    id: id(3),
    createdAt: new Date('2026-12-22T00:00:00.000Z'),
    priceHalalasPerUnit: 2000,
    latitude: 25.2,
    longitude: 46.7,
    imageMediaIds: [],
  }),
  feedListingFixture({
    id: id(4),
    createdAt: new Date('2026-12-23T00:00:00.000Z'),
    expiresAt: NOW,
    imageMediaIds: [],
  }),
  feedListingFixture({
    id: id(5),
    createdAt: new Date('2026-12-24T00:00:00.000Z'),
    status: 'paused',
    imageMediaIds: [],
  }),
  feedListingFixture({
    id: id(6),
    createdAt: new Date('2026-12-24T01:00:00.000Z'),
    seller: { ...feedListingFixture().seller, active: false },
    imageMediaIds: [],
  }),
];

function setUp() {
  const kit = feedListingTestKit(LISTINGS);
  return new BrowseFeedListingsUseCase(kit.listings, kit.views, kit.clock);
}

const ids = (page: { items: { listing: { id: string } }[] }) =>
  page.items.map((item) => item.listing.id);

describe('BrowseFeedListingsUseCase', () => {
  it('lists live listings of active sellers, newest first, with the count of every match', async () => {
    const page = await setUp().execute({ sort: 'newest', limit: 20 });

    expect(ids(page)).toEqual([id(3), id(2), id(1)]);
    expect(page.totalCount).toBe(3);
    expect(page.nextCursor).toBeNull();
  });

  it.each([
    ['nearest', [id(2), id(1), id(3)]],
    ['price_asc', [id(2), id(3), id(1)]],
    ['price_desc', [id(1), id(3), id(2)]],
  ] as const)('sorts %s', async (sort, expected) => {
    const page = await setUp().execute({ sort, near: NEAR, limit: 20 });

    expect(ids(page)).toEqual(expected);
  });

  it('gives distances to 0.1 km with near, none without', async () => {
    const useCase = setUp();

    const near = await useCase.execute({
      sort: 'nearest',
      near: NEAR,
      limit: 1,
    });
    const plain = await useCase.execute({ sort: 'newest', limit: 1 });

    expect(near.items[0]?.distanceKm).toBe(1.1);
    expect(plain.items[0]?.distanceKm).toBeNull();
  });

  it('pages each sort with its cursor, keeping totalCount', async () => {
    const useCase = setUp();
    for (const sort of [
      'newest',
      'nearest',
      'price_asc',
      'price_desc',
    ] as const) {
      const seen: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await useCase.execute({
          sort,
          near: NEAR,
          limit: 2,
          ...(cursor === undefined ? {} : { cursor }),
        });
        expect(page.totalCount).toBe(3);
        seen.push(...ids(page));
        cursor = page.nextCursor ?? undefined;
      } while (cursor !== undefined);
      expect(seen.sort()).toEqual([id(1), id(2), id(3)]);
    }
  });

  it('refuses a cursor read with other filters or another sort', async () => {
    const useCase = setUp();
    const first = await useCase.execute({ sort: 'price_asc', limit: 1 });
    const cursor = first.nextCursor ?? '';

    const invalid = [
      'VALIDATION_FAILED',
      [{ field: 'cursor', constraints: ['isFeedCursor'] }],
    ];
    expect(
      await feedErrorOf(
        useCase.execute({ sort: 'price_desc', limit: 1, cursor }),
      ),
    ).toEqual(invalid);
    expect(
      await feedErrorOf(
        useCase.execute({ sort: 'price_asc', priceMin: 1, limit: 1, cursor }),
      ),
    ).toEqual(invalid);
  });

  it('refuses a forged price cursor past the int column, so it never reaches SQL', async () => {
    const useCase = setUp();
    const first = await useCase.execute({ sort: 'price_asc', limit: 1 });
    const real = decodeFeedSortCursor(first.nextCursor ?? '');
    if (real === null) throw new Error('the first page has no cursor');
    const cursor = encodeFeedSortCursor({ ...real, sortValue: 1e20 });

    expect(
      await feedErrorOf(
        useCase.execute({ sort: 'price_asc', limit: 1, cursor }),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'cursor', constraints: ['isFeedCursor'] }],
    ]);
  });

  it('refuses priceMin over priceMax and nearest without near', async () => {
    const useCase = setUp();

    expect(
      await feedErrorOf(
        useCase.execute({ sort: 'newest', priceMin: 5, priceMax: 4, limit: 1 }),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'priceMax', constraints: ['atLeastPriceMin'] }],
    ]);
    expect(
      await feedErrorOf(useCase.execute({ sort: 'nearest', limit: 1 })),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'near', constraints: ['requiredForNearest'] }],
    ]);
  });

  it('filters by price, inclusive', async () => {
    const page = await setUp().execute({
      sort: 'price_asc',
      priceMin: 1000,
      priceMax: 2000,
      limit: 20,
    });

    expect(ids(page)).toEqual([id(2), id(3)]);
    expect(page.totalCount).toBe(2);
  });

  it('leaves out the listings of sellers the signed-in viewer blocked, from the count too (#998)', async () => {
    const BLOCKED = '00000000-0000-4000-8000-0000000000bb';
    const kit = feedListingTestKit(
      LISTINGS.map((listing) =>
        listing.id === id(2) ? { ...listing, sellerId: BLOCKED } : listing,
      ),
    );
    const blockedBy = (viewerId: string) =>
      Promise.resolve(viewerId === 'viewer' ? [BLOCKED] : []);
    const browse = new BrowseFeedListingsUseCase(
      kit.listings,
      kit.views,
      kit.clock,
      { blockedBy },
    );

    const signedIn = await browse.execute(
      { sort: 'newest', limit: 20 },
      'viewer',
    );
    const guest = await browse.execute({ sort: 'newest', limit: 20 });

    expect(ids(signedIn)).toEqual([id(3), id(1)]);
    expect(signedIn.totalCount).toBe(2);
    expect(ids(guest)).toEqual([id(3), id(2), id(1)]);
  });
});
