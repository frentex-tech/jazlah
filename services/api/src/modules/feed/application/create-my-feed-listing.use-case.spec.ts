import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { feedListingFixture } from '../domain/fakes/in-memory-feed-listings.fake';
import type { FeedListingFields } from '../domain/feed-listing-fields.type';
import { CreateMyFeedListingUseCase } from './create-my-feed-listing.use-case';
import {
  IMAGE,
  IMAGE_2,
  NOW,
  SELLER,
  feedErrorOf,
  feedListingTestKit,
} from './feed-listing-test-kit.fake';

const TYPE = '00000000-0000-4000-8000-0000000f0001';
const HIDDEN = '00000000-0000-4000-8000-0000000f0002';
const FIELDS: FeedListingFields = {
  typeId: TYPE,
  title: 'برسيم حجازي درجة أولى',
  description: null,
  quantity: 120,
  minOrderQuantity: 10,
  unit: 'bale',
  unitWeightKg: 20,
  priceHalalasPerUnit: 3800,
  city: 'الخرج',
  latitude: 24.1556,
  longitude: 47.3346,
  imageMediaIds: [IMAGE],
  deliveryAvailable: true,
  deliveryNotes: 'داخل الخرج والرياض',
};

/** Replays the first result of a key and refuses another fingerprint, as `IdempotencyRunner` does. */
function replaying() {
  const outcomes = new Map<string, { value: unknown; fingerprint?: string }>();
  return {
    runOnce: async <T>(
      operation: string,
      key: string,
      work: () => Promise<T>,
      fingerprint?: string,
    ): Promise<T> => {
      const stored = outcomes.get(`${operation}:${key}`);
      if (stored !== undefined) {
        if (stored.fingerprint !== fingerprint)
          throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
        return stored.value as T;
      }
      const value = await work();
      outcomes.set(`${operation}:${key}`, { value, fingerprint });
      return value;
    },
  };
}

function setUp(existing = [] as ReturnType<typeof feedListingFixture>[]) {
  const kit = feedListingTestKit(existing);
  kit.listings.types.set(HIDDEN, { id: HIDDEN, isHidden: true });
  const useCase = new CreateMyFeedListingUseCase(
    kit.eligibility,
    kit.listings,
    kit.images,
    kit.settings,
    kit.views,
    kit.transactions,
    replaying(),
    kit.clock,
  );
  return { kit, useCase };
}

describe('CreateMyFeedListingUseCase', () => {
  it('posts an active listing for listingDays, under the seller lock', async () => {
    const { kit, useCase } = setUp();

    const { listing, created } = await useCase.execute(SELLER, FIELDS, 'key-1');

    expect(created).toBe(true);
    expect(listing.status).toBe('active');
    expect(listing.listing.expiresAt).toEqual(
      new Date(NOW.getTime() + 30 * 24 * 3_600_000),
    );
    expect(listing.pricePerKgHalalas).toBe(190);
    expect(listing.images).toEqual([
      { mediaId: IMAGE, url: `https://media.test/${IMAGE}` },
    ]);
    expect(listing.allowedActions).toEqual([
      'edit',
      'pause',
      'renew',
      'delete',
    ]);
    expect(kit.locks()).toContain(`seller:${SELLER}`);
    expect(kit.banChecks).toEqual([SELLER]);
  });

  it('answers a repeat of the key and body with the first listing, not created', async () => {
    const { kit, useCase } = setUp();
    const first = await useCase.execute(SELLER, FIELDS, 'key-1');

    const again = await useCase.execute(SELLER, FIELDS, 'key-1');

    expect(again.created).toBe(false);
    expect(again.listing.listing.id).toBe(first.listing.listing.id);
    expect(kit.listings.rows.size).toBe(1);
  });

  it('refuses the key with another body', async () => {
    const { useCase } = setUp();
    await useCase.execute(SELLER, FIELDS, 'key-1');

    expect(
      await feedErrorOf(
        useCase.execute(SELLER, { ...FIELDS, quantity: 5 }, 'key-1'),
      ),
    ).toEqual(['IDEMPOTENCY_KEY_REUSED', undefined]);
  });

  it('refuses a user who is not a seller', async () => {
    const { useCase } = setUp();

    expect(await feedErrorOf(useCase.execute('buyer', FIELDS, 'k'))).toEqual([
      'FEED_SELLER_REQUIRED',
      undefined,
    ]);
  });

  it.each([
    [
      'an unknown type',
      { typeId: '00000000-0000-4000-8000-0000000f0009' },
      ['VALIDATION_FAILED', [{ field: 'typeId', constraints: ['isFeedType'] }]],
    ],
    [
      'a hidden type',
      { typeId: HIDDEN },
      ['FEED_TYPE_HIDDEN', { typeId: HIDDEN }],
    ],
    [
      'a weight on ton',
      { unit: 'ton' as const },
      [
        'VALIDATION_FAILED',
        [{ field: 'unitWeightKg', constraints: ['onlyForBaleOrBag'] }],
      ],
    ],
    [
      "another user's file",
      { imageMediaIds: ['00000000-0000-4000-8000-0000000c0009'] },
      ['MEDIA_NOT_FOUND', { mediaId: '00000000-0000-4000-8000-0000000c0009' }],
    ],
  ])('refuses %s', async (_label, change, expected) => {
    const { kit, useCase } = setUp();

    expect(
      await feedErrorOf(useCase.execute(SELLER, { ...FIELDS, ...change }, 'k')),
    ).toEqual(expected);
    expect(kit.listings.rows.size).toBe(0);
  });

  it('refuses a file not confirmed yet', async () => {
    const { kit, useCase } = setUp();
    const pending = '00000000-0000-4000-8000-0000000c0003';
    kit.images.files.push({
      id: pending,
      ownerId: SELLER,
      purpose: 'feed.listing-image',
      isReady: false,
    });

    expect(
      await feedErrorOf(
        useCase.execute(SELLER, { ...FIELDS, imageMediaIds: [pending] }, 'k'),
      ),
    ).toEqual(['MEDIA_NOT_READY', { mediaId: pending }]);
  });

  it('refuses a photo of another listing', async () => {
    const { useCase } = setUp([feedListingFixture({ imageMediaIds: [IMAGE] })]);

    expect(await feedErrorOf(useCase.execute(SELLER, FIELDS, 'k'))).toEqual([
      'MEDIA_NOT_FOUND',
      { mediaId: IMAGE },
    ]);
  });

  it('refuses a listing over maxActiveListings; expired ones do not count', async () => {
    const live = feedListingFixture({
      id: '00000000-0000-4000-8000-00000000a001',
      imageMediaIds: [],
    });
    const paused = feedListingFixture({
      id: '00000000-0000-4000-8000-00000000a002',
      status: 'paused',
      imageMediaIds: [],
    });
    const lapsed = feedListingFixture({
      id: '00000000-0000-4000-8000-00000000a003',
      expiresAt: NOW,
      imageMediaIds: [],
    });
    const { kit, useCase } = setUp([live, paused, lapsed]);
    kit.settings.settings = { ...kit.settings.settings, maxActiveListings: 3 };

    await useCase.execute(SELLER, FIELDS, 'k1');
    expect(
      await feedErrorOf(
        useCase.execute(SELLER, { ...FIELDS, imageMediaIds: [IMAGE_2] }, 'k2'),
      ),
    ).toEqual(['FEED_LISTING_LIMIT', { max: 3 }]);
  });
});
