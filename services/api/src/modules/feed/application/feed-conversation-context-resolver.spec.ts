import type { ConversationContextPreview } from '@common/conversation-context/conversation-context.port';
import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { FeedBuyRequestContexts } from './feed-buy-request-contexts';
import {
  BUYER,
  NOW,
  SELLER,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import type { FeedContextSource } from './feed-context-source.port';
import { RecordFeedBuyRequestResponse } from './record-feed-buy-request-response';
import { FeedConversationContextResolver } from './feed-conversation-context-resolver';
import { feedErrorOf } from './feed-listing-test-kit.fake';

const REQUEST = feedBuyRequestFixture({ unit: 'bale', unitWeightKg: 20 });
const LISTING_PREVIEW: ConversationContextPreview = {
  title: 'برسيم',
  typeName: { ar: 'برسيم', en: 'Alfalfa' },
  quantity: 40,
  imageUrl: 'https://media.test/1',
  status: 'active',
  available: true,
  priceHalalasPerUnit: 3500,
  unit: 'bale',
  unitWeightKg: 20,
};

function setUp(requests: FeedBuyRequest[] = [REQUEST]) {
  const kit = feedBuyRequestTestKit(requests);
  const contexts = new FeedBuyRequestContexts(
    kit.requests,
    kit.eligibility,
    kit.clock,
    new RecordFeedBuyRequestResponse(
      kit.requests,
      kit.notices,
      kit.transactions,
      kit.clock,
    ),
  );
  const listings: FeedContextSource = {
    open: () =>
      Promise.resolve({
        counterpartUserId: 'listing-seller',
        preview: LISTING_PREVIEW,
      }),
    previews: (ids) =>
      Promise.resolve(new Map(ids.map((id) => [id, LISTING_PREVIEW]))),
  };
  return {
    kit,
    contexts,
    resolver: new FeedConversationContextResolver(listings, contexts),
  };
}

describe('FeedBuyRequestContexts', () => {
  it('opens to the requester with the request card', async () => {
    const { kit, contexts } = setUp();
    expect(await contexts.open(REQUEST.id, SELLER)).toEqual({
      counterpartUserId: BUYER,
      preview: {
        title: null,
        typeName: { ar: 'برسيم', en: 'Alfalfa' },
        quantity: 5,
        imageUrl: null,
        status: 'open',
        available: true,
        priceHalalasPerUnit: 185000,
        unit: 'bale',
        unitWeightKg: 20,
      },
    });
    expect(kit.banChecks).toEqual([SELLER]);
  });

  it('refuses a caller who is not a seller', async () => {
    expect(
      await feedErrorOf(setUp().contexts.open(REQUEST.id, 'buyer-2')),
    ).toEqual(['FEED_SELLER_REQUIRED', undefined]);
  });

  it('answers an unknown request with NOT_FOUND before the seller check', async () => {
    expect(
      await feedErrorOf(setUp([]).contexts.open(REQUEST.id, 'buyer-2')),
    ).toEqual(['FEED_BUY_REQUEST_NOT_FOUND', { reason: null }]);
  });

  it.each([
    [
      'closed',
      [feedBuyRequestFixture({ status: 'closed' })],
      ['FEED_BUY_REQUEST_CLOSED', { status: 'closed' }],
    ],
    [
      'expired',
      [feedBuyRequestFixture({ expiresAt: NOW })],
      ['FEED_BUY_REQUEST_CLOSED', { status: 'expired' }],
    ],
    [
      'removed',
      [feedBuyRequestFixture({ status: 'removed' })],
      ['FEED_BUY_REQUEST_NOT_FOUND', { reason: 'removed' }],
    ],
    ['unknown', [], ['FEED_BUY_REQUEST_NOT_FOUND', { reason: null }]],
    [
      'of a disabled requester',
      [feedBuyRequestFixture({ requesterActive: false })],
      ['FEED_BUY_REQUEST_NOT_FOUND', { reason: null }],
    ],
  ])('refuses a %s request', async (_label, requests, expected) => {
    expect(
      await feedErrorOf(setUp(requests).contexts.open(REQUEST.id, SELLER)),
    ).toEqual(expected);
  });

  it('records the response once a conversation is opened, once per seller, as respond does', async () => {
    const { kit, resolver } = setUp();
    const ref = {
      contextType: 'feed_buy_request',
      contextId: REQUEST.id,
    } as const;

    await resolver.opened(ref, SELLER, 'conversation-1');
    await resolver.opened(ref, SELLER, 'conversation-1');

    expect([...kit.requests.responses]).toEqual([`${REQUEST.id}:${SELLER}`]);
    expect(
      kit.notices.responded.map(({ request, sellerId }) => [
        request.requestId,
        request.requesterId,
        request.conversationId,
        sellerId,
      ]),
    ).toEqual([[REQUEST.id, BUYER, 'conversation-1', SELLER]]);
  });

  it('records nothing for a listing conversation or a missing request', async () => {
    const { kit, resolver } = setUp();
    await resolver.opened(
      { contextType: 'feed_listing', contextId: 'l-1' },
      SELLER,
      'conversation-1',
    );
    await resolver.opened(
      { contextType: 'feed_buy_request', contextId: 'missing' },
      SELLER,
      'conversation-1',
    );
    expect(kit.requests.responses.size).toBe(0);
    expect(kit.notices.responded).toEqual([]);
  });

  it('previews any status and leaves a missing id out', async () => {
    const closed = feedBuyRequestFixture({ status: 'closed' });
    const cards = await setUp([closed]).contexts.previews([
      closed.id,
      'missing',
    ]);
    expect([...cards.keys()]).toEqual([closed.id]);
    expect(cards.get(closed.id)).toMatchObject({
      status: 'closed',
      available: false,
    });
  });
});

describe('FeedConversationContextResolver', () => {
  it('sends each type to its source', async () => {
    const { resolver } = setUp();
    expect(
      (
        await resolver.open(
          { contextType: 'feed_listing', contextId: 'l-1' },
          SELLER,
        )
      ).counterpartUserId,
    ).toBe('listing-seller');
    expect(
      (
        await resolver.open(
          { contextType: 'feed_buy_request', contextId: REQUEST.id },
          SELLER,
        )
      ).counterpartUserId,
    ).toBe(BUYER);
  });

  it('merges previews keyed by type and id', async () => {
    const cards = await setUp().resolver.previews([
      { contextType: 'feed_listing', contextId: 'l-1' },
      { contextType: 'feed_buy_request', contextId: REQUEST.id },
      { contextType: 'feed_buy_request', contextId: REQUEST.id },
    ]);
    expect([...cards.keys()].sort()).toEqual([
      `feed_buy_request:${REQUEST.id}`,
      'feed_listing:l-1',
    ]);
    expect(cards.get('feed_listing:l-1')).toBe(LISTING_PREVIEW);
  });
});
