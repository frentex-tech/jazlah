import type { OpenConversationInput } from '@common/conversation-context/conversation-opener.port';
import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import {
  BUYER,
  NOW,
  SELLER,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { RecordFeedBuyRequestResponse } from './record-feed-buy-request-response';
import { RespondToFeedBuyRequestUseCase } from './respond-to-feed-buy-request.use-case';

const REQUEST = feedBuyRequestFixture();
const CONVERSATION = { id: 'conversation-1' };

function setUp(requests: FeedBuyRequest[] = [REQUEST], withOpener = true) {
  const kit = feedBuyRequestTestKit(requests);
  const opened: OpenConversationInput[] = [];
  const opener = {
    open: (input: OpenConversationInput) => {
      opened.push(input);
      return Promise.resolve(CONVERSATION);
    },
  };
  const useCase = new RespondToFeedBuyRequestUseCase(
    kit.requests,
    kit.eligibility,
    new RecordFeedBuyRequestResponse(
      kit.requests,
      kit.notices,
      kit.transactions,
      kit.clock,
    ),
    kit.flags,
    kit.clock,
    withOpener ? opener : null,
  );
  return { kit, useCase, opened };
}

describe('RespondToFeedBuyRequestUseCase', () => {
  it('opens the conversation, records the seller once and notifies the requester', async () => {
    const { kit, useCase, opened } = setUp();

    expect(await useCase.execute(REQUEST.id, SELLER)).toBe(CONVERSATION);

    expect(opened).toEqual([
      {
        contextType: 'feed_buy_request',
        contextId: REQUEST.id,
        initiatorId: SELLER,
      },
    ]);
    expect([...kit.requests.responses]).toEqual([`${REQUEST.id}:${SELLER}`]);
    expect(kit.notices.responded).toEqual([
      {
        request: {
          requestId: REQUEST.id,
          requesterId: BUYER,
          conversationId: CONVERSATION.id,
          titleAr: 'مطلوب 5 طن برسيم',
          titleEn: 'Wanted: 5 tons of alfalfa',
        },
        sellerId: SELLER,
      },
    ]);
    expect(kit.banChecks).toEqual([SELLER]);
  });

  it('gives one row and one notice for a double respond, and the conversation both times', async () => {
    const { kit, useCase, opened } = setUp();

    await useCase.execute(REQUEST.id, SELLER);
    expect(await useCase.execute(REQUEST.id, SELLER)).toBe(CONVERSATION);

    expect(opened).toHaveLength(2);
    expect(kit.requests.responses.size).toBe(1);
    expect(kit.notices.responded).toHaveLength(1);
    expect((await kit.requests.findById(REQUEST.id))?.responsesCount).toBe(1);
  });

  it('returns the existing conversation after the request closed', async () => {
    const { kit, useCase, opened } = setUp();
    await useCase.execute(REQUEST.id, SELLER);
    await kit.requests.setStatus(REQUEST.id, 'closed');

    expect(await useCase.execute(REQUEST.id, SELLER)).toBe(CONVERSATION);
    expect(opened).toHaveLength(2);
    expect(kit.notices.responded).toHaveLength(1);
  });

  it('refuses while the chat flag is off, before anything else', async () => {
    const { kit, useCase, opened } = setUp();
    kit.flags.values.set('chat', false);

    expect(await feedErrorOf(useCase.execute(REQUEST.id, 'nobody'))).toEqual([
      'FEATURE_DISABLED',
      { feature: 'chat' },
    ]);
    expect(opened).toEqual([]);
  });

  it('refuses a customer who is not an approved seller', async () => {
    const { useCase, opened } = setUp();

    expect(await feedErrorOf(useCase.execute(REQUEST.id, BUYER))).toEqual([
      'FEED_SELLER_REQUIRED',
      undefined,
    ]);
    expect(opened).toEqual([]);
  });

  it.each([
    ['closed', { status: 'closed' as const }, 'closed'],
    ['expired as of now', { expiresAt: NOW }, 'expired'],
  ])(
    'refuses a %s request with FEED_BUY_REQUEST_CLOSED',
    async (_label, overrides, status) => {
      const { kit, useCase, opened } = setUp([
        feedBuyRequestFixture(overrides),
      ]);

      expect(await feedErrorOf(useCase.execute(REQUEST.id, SELLER))).toEqual([
        'FEED_BUY_REQUEST_CLOSED',
        { status },
      ]);
      expect(opened).toEqual([]);
      expect(kit.notices.responded).toEqual([]);
    },
  );

  it.each([
    ['removed', [feedBuyRequestFixture({ status: 'removed' })], 'removed'],
    ['unknown', [], null],
    [
      'of a disabled requester',
      [feedBuyRequestFixture({ requesterActive: false })],
      null,
    ],
  ])(
    'answers FEED_BUY_REQUEST_NOT_FOUND for a %s request',
    async (_label, requests, reason) => {
      const { useCase } = setUp(requests);

      expect(await feedErrorOf(useCase.execute(REQUEST.id, SELLER))).toEqual([
        'FEED_BUY_REQUEST_NOT_FOUND',
        { reason },
      ]);
    },
  );

  it('refuses the seller’s own request (CONVERSATION_SELF once chat lands)', async () => {
    const { useCase, opened } = setUp([
      feedBuyRequestFixture({ requesterId: SELLER }),
    ]);

    expect(await feedErrorOf(useCase.execute(REQUEST.id, SELLER))).toEqual([
      'CONVERSATION_SELF',
      undefined,
    ]);
    expect(opened).toEqual([]);
  });

  it('answers NOT_FOUND without chat, after the rule checks, recording nothing', async () => {
    const { kit, useCase } = setUp([REQUEST], false);

    expect(await feedErrorOf(useCase.execute(REQUEST.id, SELLER))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
    expect(kit.requests.responses.size).toBe(0);
    expect(kit.notices.responded).toEqual([]);
  });
});
