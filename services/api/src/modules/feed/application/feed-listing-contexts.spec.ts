import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import { FeedListingContexts } from './feed-listing-contexts';
import {
  feedErrorOf,
  feedListingTestKit,
  IMAGE,
  NOW,
  SELLER,
} from './feed-listing-test-kit.fake';

const ID = '00000000-0000-4000-8000-00000000a001';
const BUYER = 'buyer-1';

function setUp(listings: FeedListing[]) {
  const kit = feedListingTestKit(listings);
  return {
    kit,
    contexts: new FeedListingContexts(
      kit.eligibility,
      kit.listings,
      kit.images,
      kit.clock,
    ),
  };
}

const PREVIEW = {
  title: 'برسيم حجازي درجة أولى',
  typeName: { ar: 'برسيم', en: 'Alfalfa' },
  quantity: 120,
  imageUrl: `https://media.test/${IMAGE}`,
  status: 'active',
  available: true,
  priceHalalasPerUnit: 3800,
  unit: 'bale',
  unitWeightKg: 20,
};

describe('FeedListingContexts', () => {
  it('opens on a live listing with the seller as counterpart, checking the ban', async () => {
    const { kit, contexts } = setUp([feedListingFixture()]);

    expect(await contexts.open(ID, BUYER)).toEqual({
      counterpartUserId: SELLER,
      preview: PREVIEW,
    });
    expect(kit.banChecks).toEqual([BUYER]);
  });

  it.each([
    [
      'paused',
      { status: 'paused' as const },
      ['FEED_LISTING_NOT_AVAILABLE', { status: 'paused' }],
    ],
    [
      'expired (D-7)',
      { expiresAt: NOW },
      ['FEED_LISTING_NOT_AVAILABLE', { status: 'expired' }],
    ],
    [
      'removed',
      { status: 'removed' as const },
      ['FEED_LISTING_NOT_FOUND', { reason: 'removed' }],
    ],
    [
      'deleted',
      { status: 'deleted' as const },
      ['FEED_LISTING_NOT_FOUND', { reason: 'deleted' }],
    ],
    [
      'a disabled seller',
      { seller: { ...feedListingFixture().seller, active: false } },
      ['FEED_LISTING_NOT_FOUND', { reason: null }],
    ],
    [
      'a banned seller',
      {
        seller: { ...feedListingFixture().seller, active: false, banned: true },
      },
      ['FEED_LISTING_NOT_FOUND', { reason: 'seller_banned' }],
    ],
  ])('refuses to open on %s', async (_label, change, expected) => {
    const { contexts } = setUp([feedListingFixture(change)]);

    expect(await feedErrorOf(contexts.open(ID, BUYER))).toEqual(expected);
  });

  it('refuses an unknown id', async () => {
    const { contexts } = setUp([]);

    expect(await feedErrorOf(contexts.open(ID, BUYER))).toEqual([
      'FEED_LISTING_NOT_FOUND',
      { reason: null },
    ]);
  });

  it("previews any status but leaves deleted and missing ids out, for chat's removed card", async () => {
    const deleted = feedListingFixture({
      id: '00000000-0000-4000-8000-00000000a002',
      status: 'deleted',
      imageMediaIds: [],
    });
    const { contexts } = setUp([
      feedListingFixture({ expiresAt: NOW }),
      deleted,
    ]);

    const previews = await contexts.previews([
      ID,
      deleted.id,
      '00000000-0000-4000-8000-00000000ffff',
    ]);

    expect([...previews.keys()]).toEqual([ID]);
    expect(previews.get(ID)).toEqual({
      ...PREVIEW,
      status: 'expired',
      available: false,
    });
  });

  it('drops the cover of a moderation-removed listing but keeps its title', async () => {
    const { contexts } = setUp([feedListingFixture({ status: 'removed' })]);

    expect((await contexts.previews([ID])).get(ID)).toEqual({
      ...PREVIEW,
      imageUrl: null,
      status: 'removed',
      available: false,
    });
  });
});
