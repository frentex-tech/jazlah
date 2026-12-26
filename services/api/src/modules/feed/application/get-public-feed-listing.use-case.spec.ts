import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import {
  feedErrorOf,
  feedListingTestKit,
  NOW,
} from './feed-listing-test-kit.fake';
import { GetPublicFeedListingUseCase } from './get-public-feed-listing.use-case';

const ID = '00000000-0000-4000-8000-00000000a001';

function setUp(listing: FeedListing = feedListingFixture()) {
  const kit = feedListingTestKit([listing]);
  return {
    kit,
    useCase: new GetPublicFeedListingUseCase(
      kit.listings,
      kit.views,
      kit.counter,
      kit.clock,
    ),
  };
}

describe('GetPublicFeedListingUseCase', () => {
  it('answers a live listing and counts a view', async () => {
    const { kit, useCase } = setUp();

    const view = await useCase.execute(ID, {
      latitude: 24.1556,
      longitude: 47.3346,
    });

    expect(view.status).toBe('active');
    expect(view.distanceKm).toBe(0);
    expect(kit.listings.views).toEqual([ID]);
  });

  it.each([
    ['expired', { expiresAt: NOW }, 'expired'],
    ['paused', { status: 'paused' as const }, 'paused'],
    ['removed', { status: 'removed' as const }, 'removed'],
    ['deleted', { status: 'deleted' as const }, 'deleted'],
    [
      'a disabled seller',
      { seller: { ...feedListingFixture().seller, active: false } },
      null,
    ],
    [
      'a banned seller',
      {
        seller: { ...feedListingFixture().seller, active: false, banned: true },
      },
      'seller_banned',
    ],
  ])(
    'answers FEED_LISTING_NOT_FOUND for %s, counting nothing',
    async (_label, change, reason) => {
      const { kit, useCase } = setUp(feedListingFixture(change));

      expect(await feedErrorOf(useCase.execute(ID))).toEqual([
        'FEED_LISTING_NOT_FOUND',
        { reason },
      ]);
      expect(kit.listings.views).toEqual([]);
    },
  );

  it('answers reason null for an unknown id', async () => {
    const { useCase } = setUp();

    expect(
      await feedErrorOf(
        useCase.execute('00000000-0000-4000-8000-00000000ffff'),
      ),
    ).toEqual(['FEED_LISTING_NOT_FOUND', { reason: null }]);
  });
});
