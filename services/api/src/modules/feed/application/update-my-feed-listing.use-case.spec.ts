import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import {
  IMAGE,
  IMAGE_2,
  NOW,
  OTHER,
  SELLER,
  feedErrorOf,
  feedListingTestKit,
} from './feed-listing-test-kit.fake';
import { UpdateMyFeedListingUseCase } from './update-my-feed-listing.use-case';

const ID = '00000000-0000-4000-8000-00000000a001';
const HIDDEN = '00000000-0000-4000-8000-0000000f0002';

function setUp(listings: FeedListing[] = [feedListingFixture()]) {
  const kit = feedListingTestKit(listings);
  kit.listings.types.set(HIDDEN, { id: HIDDEN, isHidden: true });
  const useCase = new UpdateMyFeedListingUseCase(
    kit.eligibility,
    kit.listings,
    kit.images,
    kit.views,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

describe('UpdateMyFeedListingUseCase', () => {
  it('changes the fields sent and keeps the status and expiresAt', async () => {
    const { kit, useCase } = setUp();

    const view = await useCase.execute(SELLER, ID, {
      title: 'برسيم جديد',
      imageMediaIds: [IMAGE_2, IMAGE],
    });

    expect(view.listing.title).toBe('برسيم جديد');
    expect(view.listing.imageMediaIds).toEqual([IMAGE_2, IMAGE]);
    expect(view.status).toBe('active');
    expect(view.listing.expiresAt).toEqual(feedListingFixture().expiresAt);
    expect(kit.banChecks).toEqual([SELLER]);
    expect(kit.locks()).toEqual([`listing:${ID}`]);
  });

  it('edits an expired listing, which stays expired', async () => {
    const { useCase } = setUp([feedListingFixture({ expiresAt: NOW })]);

    expect((await useCase.execute(SELLER, ID, { quantity: 50 })).status).toBe(
      'expired',
    );
  });

  it('drops the weight when the unit moves to ton, and the notes when delivery ends', async () => {
    const { useCase } = setUp();

    const view = await useCase.execute(SELLER, ID, {
      unit: 'ton',
      deliveryAvailable: false,
    });

    expect(view.listing.unitWeightKg).toBeNull();
    expect(view.listing.deliveryNotes).toBeNull();
    expect(view.pricePerKgHalalas).toBe(4);
  });

  it('refuses a weight sent with ton', async () => {
    const { useCase } = setUp();

    expect(
      await feedErrorOf(
        useCase.execute(SELLER, ID, { unit: 'ton', unitWeightKg: 20 }),
      ),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'unitWeightKg', constraints: ['onlyForBaleOrBag'] }],
    ]);
  });

  it('refuses a minimum over the merged quantity', async () => {
    const { useCase } = setUp();

    expect(
      await feedErrorOf(useCase.execute(SELLER, ID, { quantity: 5 })),
    ).toEqual([
      'VALIDATION_FAILED',
      [{ field: 'minOrderQuantity', constraints: ['atMostQuantity'] }],
    ]);
  });

  it('refuses a change to a hidden type but keeps a type that became hidden', async () => {
    const { useCase } = setUp([
      feedListingFixture({
        type: { ...feedListingFixture().type, id: HIDDEN, isHidden: true },
      }),
    ]);

    expect(
      (await useCase.execute(SELLER, ID, { typeId: HIDDEN, quantity: 50 }))
        .listing.quantity,
    ).toBe(50);
    const other = setUp();
    expect(
      await feedErrorOf(other.useCase.execute(SELLER, ID, { typeId: HIDDEN })),
    ).toEqual(['FEED_TYPE_HIDDEN', { typeId: HIDDEN }]);
  });

  it('refuses a photo of another listing', async () => {
    const { useCase } = setUp([
      feedListingFixture(),
      feedListingFixture({
        id: '00000000-0000-4000-8000-00000000a002',
        imageMediaIds: [IMAGE_2],
      }),
    ]);

    expect(
      await feedErrorOf(
        useCase.execute(SELLER, ID, { imageMediaIds: [IMAGE_2] }),
      ),
    ).toEqual(['MEDIA_NOT_FOUND', { mediaId: IMAGE_2 }]);
  });

  it.each(['removed', 'deleted'] as const)(
    'refuses an edit of a %s listing',
    async (status) => {
      const { useCase } = setUp([feedListingFixture({ status })]);

      expect(
        await feedErrorOf(useCase.execute(SELLER, ID, { quantity: 50 })),
      ).toEqual([
        'FEED_LISTING_ACTION_NOT_ALLOWED',
        { status, action: 'edit' },
      ]);
    },
  );

  it("answers NOT_FOUND for another seller's listing", async () => {
    const { useCase } = setUp();

    expect(
      await feedErrorOf(useCase.execute(OTHER, ID, { quantity: 50 })),
    ).toEqual(['NOT_FOUND', undefined]);
  });
});
