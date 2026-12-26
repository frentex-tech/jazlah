import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import {
  feedErrorOf,
  feedListingTestKit,
  OTHER,
  SELLER,
} from './feed-listing-test-kit.fake';
import { GetMyFeedListingUseCase } from './get-my-feed-listing.use-case';

const ID = '00000000-0000-4000-8000-00000000a001';

function setUp(
  status: 'active' | 'deleted' | 'removed' = 'active',
  banned = false,
) {
  const kit = feedListingTestKit([
    feedListingFixture({
      status,
      removedReasonCode: status === 'removed' ? 'fraud' : null,
    }),
  ]);
  if (banned) kit.sellers.banned.add(SELLER);
  return new GetMyFeedListingUseCase(kit.eligibility, kit.listings, kit.views);
}

describe('GetMyFeedListingUseCase', () => {
  it.each(['active', 'deleted', 'removed'] as const)(
    'answers the owner a %s listing',
    async (status) => {
      const view = await setUp(status).execute(SELLER, ID);

      expect(view.status).toBe(status);
      expect(view.conversationsCount).toBe(0);
    },
  );

  it('offers a banned owner only pause and delete (K-11)', async () => {
    expect((await setUp('active').execute(SELLER, ID)).allowedActions).toEqual([
      'edit',
      'pause',
      'renew',
      'delete',
    ]);
    expect(
      (await setUp('active', true).execute(SELLER, ID)).allowedActions,
    ).toEqual(['pause', 'delete']);
  });

  it("answers NOT_FOUND for another seller's listing", async () => {
    expect(await feedErrorOf(setUp().execute(OTHER, ID))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });

  it('refuses a user who is not a seller', async () => {
    expect(await feedErrorOf(setUp().execute('buyer', ID))).toEqual([
      'FEED_SELLER_REQUIRED',
      undefined,
    ]);
  });
});
