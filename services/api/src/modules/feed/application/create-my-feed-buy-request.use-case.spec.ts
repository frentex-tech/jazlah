import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  ALFALFA,
  feedBuyRequestFixture,
} from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import { CreateMyFeedBuyRequestUseCase } from './create-my-feed-buy-request.use-case';
import {
  BUYER,
  NOW,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';

const HIDDEN = '00000000-0000-4000-8000-0000000f0002';
const FIELDS: FeedBuyRequestFields = {
  typeId: ALFALFA.id,
  quantity: 5,
  unit: 'ton',
  unitWeightKg: null,
  budgetHalalasPerUnit: 185000,
  city: 'الرياض',
  location: { latitude: 24.7136, longitude: 46.6753 },
  neededBy: '2027-01-05',
  notes: null,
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

function setUp(existing = 0) {
  const kit = feedBuyRequestTestKit(
    Array.from({ length: existing }, (_, n) =>
      feedBuyRequestFixture({
        id: `00000000-0000-4000-8000-00000000${String(n).padStart(4, '0')}`,
      }),
    ),
  );
  kit.requests.types.set(HIDDEN, { ...ALFALFA, id: HIDDEN, isHidden: true });
  const useCase = new CreateMyFeedBuyRequestUseCase(
    kit.requests,
    kit.settings,
    kit.names,
    kit.eligibility,
    kit.transactions,
    replaying(),
    kit.clock,
  );
  const post = (fields: Partial<FeedBuyRequestFields> = {}, key = 'key-1') =>
    useCase.execute({
      ...FIELDS,
      ...fields,
      userId: BUYER,
      idempotencyKey: key,
    });
  return { kit, post };
}

describe('CreateMyFeedBuyRequestUseCase', () => {
  it('posts an open request ending with neededBy, under the requester lock', async () => {
    const { kit, post } = setUp();

    const { view, created } = await post();

    expect(created).toBe(true);
    expect(view.status).toBe('open');
    expect(view.requesterFirstName).toBe('منصور');
    expect(view.request).toMatchObject({
      requesterId: BUYER,
      neededBy: '2027-01-05',
      createdAt: NOW,
      expiresAt: new Date('2027-01-05T20:59:59.000Z'),
      location: FIELDS.location,
    });
    expect(kit.requests.locks).toEqual([BUYER]);
    expect(kit.banChecks).toEqual([BUYER]);
  });

  it('caps the life at buyRequestDays without neededBy', async () => {
    const { post } = setUp();
    const { view } = await post({ neededBy: null });
    expect(view.request.expiresAt).toEqual(
      new Date('2027-01-09T09:00:00.000Z'),
    );
  });

  it('answers a repeat of the key and body with the first request, not created', async () => {
    const { kit, post } = setUp();
    const first = await post();

    const again = await post();

    expect(again.created).toBe(false);
    expect(again.view.request.id).toBe(first.view.request.id);
    expect(kit.requests.rows.size).toBe(1);
  });

  it('refuses the key with another body', async () => {
    const { post } = setUp();
    await post();
    expect(await feedErrorOf(post({ quantity: 6 }))).toEqual([
      'IDEMPOTENCY_KEY_REUSED',
      undefined,
    ]);
  });

  it('refuses an 11th open request', async () => {
    const { kit, post } = setUp(10);
    expect(await feedErrorOf(post())).toEqual([
      'FEED_BUY_REQUEST_LIMIT',
      { max: 10 },
    ]);
    expect(kit.requests.rows.size).toBe(10);
  });

  it('does not count expired requests against the limit', async () => {
    const { kit, post } = setUp(10);
    const [first] = kit.requests.rows.values();
    if (first !== undefined)
      kit.requests.rows.set(first.id, { ...first, expiresAt: NOW });
    expect((await post()).created).toBe(true);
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
      'a weight on tons',
      { unitWeightKg: 20 },
      [
        'VALIDATION_FAILED',
        [{ field: 'unitWeightKg', constraints: ['onlyForBaleOrBag'] }],
      ],
    ],
    [
      'a past neededBy',
      { neededBy: '2026-12-25' },
      [
        'VALIDATION_FAILED',
        [{ field: 'neededBy', constraints: ['withinHorizon'] }],
      ],
    ],
    [
      'a neededBy past 60 days',
      { neededBy: '2027-02-25' },
      [
        'VALIDATION_FAILED',
        [{ field: 'neededBy', constraints: ['withinHorizon'] }],
      ],
    ],
  ] as const)('refuses %s', async (_label, fields, expected) => {
    const { kit, post } = setUp();
    expect(await feedErrorOf(post(fields))).toEqual(expected);
    expect(kit.requests.rows.size).toBe(0);
  });

  it('accepts a weight on bags', async () => {
    const { post } = setUp();
    const { view } = await post({ unit: 'bag', unitWeightKg: 40 });
    expect(view.request).toMatchObject({ unit: 'bag', unitWeightKg: 40 });
  });
});
