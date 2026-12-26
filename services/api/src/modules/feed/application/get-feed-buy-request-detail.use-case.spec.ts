import type { UserBlockReader } from '@common/conversation-context/user-block-reader.port';
import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import {
  BUYER,
  SELLER,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { GetFeedBuyRequestDetailUseCase } from './get-feed-buy-request-detail.use-case';
import { GetPublicFeedBuyRequestUseCase } from './get-public-feed-buy-request.use-case';

const REQUEST = feedBuyRequestFixture();

function setUp(
  request: FeedBuyRequest = REQUEST,
  blocks: UserBlockReader | null = null,
) {
  const kit = feedBuyRequestTestKit([request]);
  return {
    kit,
    detail: new GetFeedBuyRequestDetailUseCase(
      kit.requests,
      kit.names,
      kit.sellers,
      kit.clock,
      blocks,
    ),
    guest: new GetPublicFeedBuyRequestUseCase(
      kit.requests,
      kit.names,
      kit.clock,
    ),
  };
}

describe('GetFeedBuyRequestDetailUseCase', () => {
  it('lets an approved seller respond to an open request', async () => {
    expect(await setUp().detail.execute(REQUEST.id, SELLER)).toMatchObject({
      isMine: false,
      canRespond: true,
      blockedByMe: false,
      blockedMe: false,
      requesterFirstName: 'منصور',
    });
  });

  it('does not let a seller banned from the feed respond (respond answers FEED_BANNED)', async () => {
    const { kit, detail } = setUp();
    kit.sellers.banned.add(SELLER);

    expect(await detail.execute(REQUEST.id, SELLER)).toMatchObject({
      status: 'open',
      canRespond: false,
    });
  });

  it('does not let a customer who is not a seller respond', async () => {
    expect(
      (await setUp().detail.execute(REQUEST.id, 'buyer-2')).canRespond,
    ).toBe(false);
  });

  it('shows the owner their closed request, without respond', async () => {
    const view = await setUp(
      feedBuyRequestFixture({ status: 'closed' }),
    ).detail.execute(REQUEST.id, BUYER);
    expect(view).toMatchObject({
      isMine: true,
      canRespond: false,
      status: 'closed',
    });
  });

  it('hides a closed request from others with the reason', async () => {
    expect(
      await feedErrorOf(
        setUp(feedBuyRequestFixture({ status: 'closed' })).detail.execute(
          REQUEST.id,
          SELLER,
        ),
      ),
    ).toEqual(['FEED_BUY_REQUEST_NOT_FOUND', { reason: 'closed' }]);
  });

  it('turns respond off when either side blocked the other', async () => {
    const blocks = {
      between: () => Promise.resolve({ blockedByMe: false, blockedMe: true }),
      blockedBy: () => Promise.resolve([]),
    };
    expect(
      await setUp(REQUEST, blocks).detail.execute(REQUEST.id, SELLER),
    ).toMatchObject({
      canRespond: false,
      blockedMe: true,
    });
  });
});

describe('GetPublicFeedBuyRequestUseCase', () => {
  it('shows an open request', async () => {
    expect((await setUp().guest.execute(REQUEST.id)).status).toBe('open');
  });

  it.each([
    ['expired', { expiresAt: new Date('2026-12-26T09:00:00.000Z') }, 'expired'],
    ['removed', { status: 'removed' as const }, 'removed'],
    ['of a deleted requester', { requesterActive: false }, null],
  ])('hides a %s request', async (_label, overrides, reason) => {
    expect(
      await feedErrorOf(
        setUp(feedBuyRequestFixture(overrides)).guest.execute(REQUEST.id),
      ),
    ).toEqual(['FEED_BUY_REQUEST_NOT_FOUND', { reason }]);
  });
});
