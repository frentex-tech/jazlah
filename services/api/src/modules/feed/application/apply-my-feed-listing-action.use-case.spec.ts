import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import { ApplyMyFeedListingActionUseCase } from './apply-my-feed-listing-action.use-case';
import {
  NOW,
  OTHER,
  SELLER,
  feedErrorOf,
  feedListingTestKit,
} from './feed-listing-test-kit.fake';

const ID = '00000000-0000-4000-8000-00000000a001';
const RENEWED = new Date(NOW.getTime() + 30 * 24 * 3_600_000);

function setUp(listings: FeedListing[]) {
  const kit = feedListingTestKit(listings);
  const useCase = new ApplyMyFeedListingActionUseCase(
    kit.eligibility,
    kit.listings,
    kit.settings,
    kit.views,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

const others = (n: number, status: 'active' | 'paused' = 'active') =>
  Array.from({ length: n }, (_, i) =>
    feedListingFixture({
      id: `00000000-0000-4000-8000-0000000b${String(i).padStart(4, '0')}`,
      status,
      imageMediaIds: [],
    }),
  );

describe('ApplyMyFeedListingActionUseCase', () => {
  it('pauses an active listing, locking it first, without the ban check', async () => {
    const { kit, useCase } = setUp([feedListingFixture()]);

    const view = await useCase.execute(SELLER, ID, 'pause');

    expect(view.status).toBe('paused');
    expect(view.allowedActions).toEqual(['edit', 'resume', 'renew', 'delete']);
    expect(kit.locks()[0]).toBe(`listing:${ID}`);
    expect(kit.banChecks).toEqual([]);
  });

  it('answers a repeated pause unchanged', async () => {
    const paused = feedListingFixture({ status: 'paused' });
    const { kit, useCase } = setUp([paused]);

    const view = await useCase.execute(SELLER, ID, 'pause');

    expect(view.listing).toEqual(paused);
    expect(kit.locks()).toEqual([`listing:${ID}`]);
  });

  it('resumes within the limit, checking the ban', async () => {
    const { kit, useCase } = setUp([feedListingFixture({ status: 'paused' })]);

    expect((await useCase.execute(SELLER, ID, 'resume')).status).toBe('active');
    expect(kit.banChecks).toEqual([SELLER]);
  });

  it('refuses a resume at the limit, not counting the listing itself', async () => {
    const { kit, useCase } = setUp([
      feedListingFixture({ status: 'paused' }),
      ...others(2),
    ]);
    kit.settings.settings = { ...kit.settings.settings, maxActiveListings: 2 };

    expect(await feedErrorOf(useCase.execute(SELLER, ID, 'resume'))).toEqual([
      'FEED_LISTING_LIMIT',
      { max: 2 },
    ]);
    kit.settings.settings = { ...kit.settings.settings, maxActiveListings: 3 };
    expect((await useCase.execute(SELLER, ID, 'resume')).status).toBe('active');
  });

  it('renews an active listing in place and a paused one paused', async () => {
    const { useCase } = setUp([feedListingFixture({ status: 'paused' })]);

    const view = await useCase.execute(SELLER, ID, 'renew');

    expect(view.status).toBe('paused');
    expect(view.listing.expiresAt).toEqual(RENEWED);
  });

  it('renews a listing read as expired (D-7) to active, within the limit', async () => {
    const lapsed = feedListingFixture({ expiresAt: NOW });
    const { kit, useCase } = setUp([lapsed, ...others(1, 'paused')]);
    kit.settings.settings = { ...kit.settings.settings, maxActiveListings: 1 };

    expect(await feedErrorOf(useCase.execute(SELLER, ID, 'renew'))).toEqual([
      'FEED_LISTING_LIMIT',
      { max: 1 },
    ]);
    kit.settings.settings = { ...kit.settings.settings, maxActiveListings: 2 };
    const view = await useCase.execute(SELLER, ID, 'renew');
    expect(view.status).toBe('active');
    expect(view.listing.expiresAt).toEqual(RENEWED);
  });

  it('refuses a pause of an expired listing with its status and the action', async () => {
    const { useCase } = setUp([feedListingFixture({ expiresAt: NOW })]);

    expect(await feedErrorOf(useCase.execute(SELLER, ID, 'pause'))).toEqual([
      'FEED_LISTING_ACTION_NOT_ALLOWED',
      { status: 'expired', action: 'pause' },
    ]);
  });

  it('deletes, then answers a second delete unchanged', async () => {
    const { useCase } = setUp([feedListingFixture()]);

    expect((await useCase.execute(SELLER, ID, 'delete')).status).toBe(
      'deleted',
    );
    const again = await useCase.execute(SELLER, ID, 'delete');
    expect(again.status).toBe('deleted');
    expect(again.allowedActions).toEqual([]);
  });

  it.each(['pause', 'resume', 'renew', 'delete'] as const)(
    'refuses %s on a removed listing',
    async (action) => {
      const { useCase } = setUp([feedListingFixture({ status: 'removed' })]);

      expect(await feedErrorOf(useCase.execute(SELLER, ID, action))).toEqual([
        'FEED_LISTING_ACTION_NOT_ALLOWED',
        { status: 'removed', action },
      ]);
    },
  );

  it("answers NOT_FOUND for another seller's listing and an unknown id", async () => {
    const { useCase } = setUp([feedListingFixture()]);

    expect(await feedErrorOf(useCase.execute(OTHER, ID, 'pause'))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
    expect(
      await feedErrorOf(
        useCase.execute(
          SELLER,
          '00000000-0000-4000-8000-00000000ffff',
          'pause',
        ),
      ),
    ).toEqual(['NOT_FOUND', undefined]);
  });

  it('refuses a user who is not a seller', async () => {
    const { useCase } = setUp([feedListingFixture()]);

    expect(await feedErrorOf(useCase.execute('buyer', ID, 'renew'))).toEqual([
      'FEED_SELLER_REQUIRED',
      undefined,
    ]);
  });
});
