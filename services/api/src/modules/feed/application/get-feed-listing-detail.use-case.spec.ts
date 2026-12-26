import type { UserBlockReader } from '@common/conversation-context/user-block-reader.port';
import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import {
  feedErrorOf,
  feedListingTestKit,
  SELLER,
} from './feed-listing-test-kit.fake';
import { GetFeedListingDetailUseCase } from './get-feed-listing-detail.use-case';

const ID = '00000000-0000-4000-8000-00000000a001';
const BUYER = 'buyer-1';

function setUp(
  listing: FeedListing = feedListingFixture(),
  blocks?: UserBlockReader,
) {
  const kit = feedListingTestKit([listing]);
  const useCase = new GetFeedListingDetailUseCase(
    kit.listings,
    kit.phones,
    kit.views,
    kit.counter,
    kit.clock,
    kit.sellers,
    blocks,
  );
  return { kit, useCase };
}

describe('GetFeedListingDetailUseCase', () => {
  it("answers a buyer the phone and canChat, counting the view; flags false without chat's reader", async () => {
    const { kit, useCase } = setUp();

    const view = await useCase.execute(BUYER, ID);

    expect(view).toMatchObject({
      sellerPhone: '+966501234567',
      isMine: false,
      canChat: true,
      blockedByMe: false,
      blockedMe: false,
    });
    expect(kit.listings.views).toEqual([ID]);
  });

  it.each([
    [{ blockedByMe: true, blockedMe: false }],
    [{ blockedByMe: false, blockedMe: true }],
  ])('turns canChat off with a block %j', async (flags) => {
    const { useCase } = setUp(feedListingFixture(), {
      between: () => Promise.resolve(flags),
      blockedBy: () => Promise.resolve([]),
    });

    const view = await useCase.execute(BUYER, ID);

    expect(view).toMatchObject({ ...flags, canChat: false });
  });

  it('turns canChat off for a viewer banned from the feed, who still reads the listing', async () => {
    const { kit, useCase } = setUp();
    kit.sellers.banned.add(BUYER);

    const view = await useCase.execute(BUYER, ID);

    expect(view).toMatchObject({
      sellerPhone: '+966501234567',
      canChat: false,
    });
  });

  it('answers the owner any status but deleted, without counting a view', async () => {
    const { kit, useCase } = setUp(feedListingFixture({ status: 'paused' }));

    const view = await useCase.execute(SELLER, ID);

    expect(view).toMatchObject({
      isMine: true,
      canChat: false,
      status: 'paused',
    });
    expect(kit.listings.views).toEqual([]);
  });

  it('answers the owner FEED_LISTING_NOT_FOUND for a deleted listing', async () => {
    const { useCase } = setUp(feedListingFixture({ status: 'deleted' }));

    expect(await feedErrorOf(useCase.execute(SELLER, ID))).toEqual([
      'FEED_LISTING_NOT_FOUND',
      { reason: 'deleted' },
    ]);
  });

  it.each([
    ['paused', { status: 'paused' as const }, 'paused'],
    [
      'a disabled seller',
      { seller: { ...feedListingFixture().seller, active: false } },
      null,
    ],
  ])('answers others the public rule: %s', async (_label, change, reason) => {
    const { useCase } = setUp(feedListingFixture(change));

    expect(await feedErrorOf(useCase.execute(BUYER, ID))).toEqual([
      'FEED_LISTING_NOT_FOUND',
      { reason },
    ]);
  });
});
