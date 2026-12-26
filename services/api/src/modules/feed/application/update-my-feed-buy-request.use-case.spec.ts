import {
  ALFALFA,
  feedBuyRequestFixture,
} from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequestFields } from '../domain/feed-buy-request-fields.type';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import {
  BUYER,
  NOW,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { UpdateMyFeedBuyRequestUseCase } from './update-my-feed-buy-request.use-case';

const HIDDEN = '00000000-0000-4000-8000-0000000f0002';
/** Posted two days before NOW. */
const REQUEST = feedBuyRequestFixture({
  createdAt: new Date('2026-12-24T09:00:00.000Z'),
  expiresAt: new Date('2027-01-07T09:00:00.000Z'),
});

function setUp(request: FeedBuyRequest = REQUEST) {
  const kit = feedBuyRequestTestKit([request]);
  kit.requests.types.set(HIDDEN, { ...ALFALFA, id: HIDDEN, isHidden: true });
  const useCase = new UpdateMyFeedBuyRequestUseCase(
    kit.requests,
    kit.settings,
    kit.names,
    kit.eligibility,
    kit.transactions,
    kit.clock,
  );
  const edit = (changes: Partial<FeedBuyRequestFields>, userId = BUYER) =>
    useCase.execute({ id: request.id, userId, changes });
  return { kit, edit };
}

describe('UpdateMyFeedBuyRequestUseCase', () => {
  it('changes the fields sent and keeps the rest', async () => {
    const { kit, edit } = setUp();

    const view = await edit({ quantity: 8, notes: 'عاجل' });

    expect(view.request).toMatchObject({
      quantity: 8,
      notes: 'عاجل',
      city: 'الرياض',
    });
    expect(view.status).toBe('open');
    expect(kit.banChecks).toEqual([BUYER]);
  });

  it('recomputes expiresAt from the new neededBy and the original createdAt', async () => {
    const { edit } = setUp();

    expect((await edit({ neededBy: '2026-12-30' })).request.expiresAt).toEqual(
      new Date('2026-12-30T20:59:59.000Z'),
    );
    expect((await edit({ neededBy: '2027-02-20' })).request.expiresAt).toEqual(
      new Date('2027-01-07T09:00:00.000Z'),
    );
    expect((await edit({ neededBy: null })).request.neededBy).toBeNull();
  });

  it('keeps expiresAt when neededBy is not sent, even after buyRequestDays changed', async () => {
    const { kit, edit } = setUp();
    kit.settings.settings = { ...kit.settings.settings, buyRequestDays: 1 };

    const view = await edit({ notes: 'x' });

    expect(view.request.expiresAt).toEqual(REQUEST.expiresAt);
    expect(view.status).toBe('open');
  });

  it('drops a stored weight when the unit becomes tons', async () => {
    const { edit } = setUp(
      feedBuyRequestFixture({ unit: 'bag', unitWeightKg: 40 }),
    );
    expect((await edit({ unit: 'ton' })).request).toMatchObject({
      unit: 'ton',
      unitWeightKg: null,
    });
  });

  it.each([
    ['closed', { status: 'closed' as const }, 'closed'],
    ['expired as of now', { expiresAt: NOW }, 'expired'],
    ['removed', { status: 'removed' as const }, 'removed'],
  ])('refuses a %s request', async (_label, overrides, status) => {
    const { edit } = setUp(feedBuyRequestFixture(overrides));
    expect(await feedErrorOf(edit({ quantity: 8 }))).toEqual([
      'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
      { status, action: 'edit' },
    ]);
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { edit } = setUp();
    expect(await feedErrorOf(edit({ quantity: 8 }, 'buyer-2'))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });

  it.each([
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
  ] as const)('refuses %s', async (_label, changes, expected) => {
    const { kit, edit } = setUp();
    expect(await feedErrorOf(edit(changes))).toEqual(expected);
    expect(kit.requests.rows.get(REQUEST.id)).toEqual(REQUEST);
  });
});
