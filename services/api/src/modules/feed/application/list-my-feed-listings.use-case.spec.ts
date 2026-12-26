import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import {
  feedErrorOf,
  feedListingTestKit,
  NOW,
  OTHER,
  SELLER,
} from './feed-listing-test-kit.fake';
import { ListMyFeedListingsUseCase } from './list-my-feed-listings.use-case';

const at = (n: number) => new Date(Date.UTC(2026, 11, 20, n));
const ACTIVE = feedListingFixture({
  id: '00000000-0000-4000-8000-00000000a001',
  createdAt: at(1),
});
const LAPSED = feedListingFixture({
  id: '00000000-0000-4000-8000-00000000a002',
  createdAt: at(2),
  expiresAt: NOW,
  imageMediaIds: [],
});
const DELETED = feedListingFixture({
  id: '00000000-0000-4000-8000-00000000a003',
  createdAt: at(3),
  status: 'deleted',
  imageMediaIds: [],
});
const THEIRS = feedListingFixture({
  id: '00000000-0000-4000-8000-00000000a004',
  createdAt: at(4),
  sellerId: OTHER,
  imageMediaIds: [],
});

function setUp() {
  const kit = feedListingTestKit([ACTIVE, LAPSED, DELETED, THEIRS]);
  const useCase = new ListMyFeedListingsUseCase(
    kit.eligibility,
    kit.listings,
    kit.views,
    kit.clock,
  );
  return { kit, useCase };
}

describe('ListMyFeedListingsUseCase', () => {
  it("lists the seller's listings but deleted ones, newest first, with conversation counts", async () => {
    const { kit, useCase } = setUp();
    kit.counts.set(`feed_listing:${ACTIVE.id}`, 6);

    const page = await useCase.execute(SELLER, undefined, {
      cursor: null,
      limit: 20,
    });

    expect(
      page.items.map((item) => [
        item.listing.id,
        item.status,
        item.conversationsCount,
      ]),
    ).toEqual([
      [LAPSED.id, 'expired', 0],
      [ACTIVE.id, 'active', 6],
    ]);
    expect(page.nextCursor).toBeNull();
  });

  it('filters by the status as of now (D-7)', async () => {
    const { useCase } = setUp();

    const expired = await useCase.execute(SELLER, 'expired', {
      cursor: null,
      limit: 20,
    });
    const active = await useCase.execute(SELLER, 'active', {
      cursor: null,
      limit: 20,
    });

    expect(expired.items.map((item) => item.listing.id)).toEqual([LAPSED.id]);
    expect(active.items.map((item) => item.listing.id)).toEqual([ACTIVE.id]);
  });

  it('pages with a cursor', async () => {
    const { useCase } = setUp();

    const first = await useCase.execute(SELLER, undefined, {
      cursor: null,
      limit: 1,
    });

    expect(first.items).toHaveLength(1);
    expect(first.nextCursor).not.toBeNull();
  });

  it('refuses a user who is not a seller', async () => {
    const { useCase } = setUp();

    expect(
      await feedErrorOf(
        useCase.execute('buyer', undefined, { cursor: null, limit: 20 }),
      ),
    ).toEqual(['FEED_SELLER_REQUIRED', undefined]);
  });
});
