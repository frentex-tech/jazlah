import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import { ExpireFeedListingsUseCase } from './expire-feed-listings.use-case';
import { feedListingTestKit, NOW } from './feed-listing-test-kit.fake';

const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function setUp(
  listings = [
    feedListingFixture({ id: id(1), expiresAt: NOW }),
    feedListingFixture({ id: id(2), status: 'paused', expiresAt: NOW }),
    feedListingFixture({ id: id(3), expiresAt: new Date(NOW.getTime() + 1) }),
    feedListingFixture({ id: id(4), status: 'removed', expiresAt: NOW }),
  ],
) {
  const kit = feedListingTestKit(listings);
  return {
    kit,
    useCase: new ExpireFeedListingsUseCase(
      kit.listings,
      kit.notices,
      kit.transactions,
      kit.clock,
    ),
  };
}

describe('ExpireFeedListingsUseCase', () => {
  it('expires active and paused listings at expiresAt, notifying only the active ones', async () => {
    const { kit, useCase } = setUp();

    expect(await useCase.execute()).toBe(2);

    expect(kit.listings.rows.get(id(1))?.status).toBe('expired');
    expect(kit.listings.rows.get(id(2))?.status).toBe('expired');
    expect(kit.listings.rows.get(id(3))?.status).toBe('active');
    expect(kit.listings.rows.get(id(4))?.status).toBe('removed');
    expect(kit.notices.expired.map((notice) => notice.listingId)).toEqual([
      id(1),
    ]);
  });

  it('does nothing the second time', async () => {
    const { kit, useCase } = setUp();
    await useCase.execute();

    expect(await useCase.execute()).toBe(0);
    expect(kit.notices.expired).toHaveLength(1);
  });

  it('runs batches of 200 until one comes back short', async () => {
    const { kit, useCase } = setUp(
      Array.from({ length: 450 }, (_, n) =>
        feedListingFixture({
          id: id(n + 1),
          expiresAt: NOW,
          imageMediaIds: [],
        }),
      ),
    );

    expect(await useCase.execute()).toBe(450);
    expect(kit.notices.expired).toHaveLength(450);
  });
});
