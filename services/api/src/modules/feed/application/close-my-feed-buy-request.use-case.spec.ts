import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { CloseMyFeedBuyRequestUseCase } from './close-my-feed-buy-request.use-case';
import {
  BUYER,
  NOW,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';

function setUp(request: FeedBuyRequest = feedBuyRequestFixture()) {
  const kit = feedBuyRequestTestKit([request]);
  const useCase = new CloseMyFeedBuyRequestUseCase(
    kit.requests,
    kit.names,
    kit.sellers,
    kit.transactions,
    kit.clock,
  );
  return {
    kit,
    close: (userId = BUYER) => useCase.execute(request.id, userId),
  };
}

describe('CloseMyFeedBuyRequestUseCase', () => {
  it('closes an open request, and a second close changes nothing', async () => {
    const { kit, close } = setUp();

    expect((await close()).status).toBe('closed');
    const before = kit.requests.rows.get(feedBuyRequestFixture().id);
    expect((await close()).status).toBe('closed');
    expect(kit.requests.rows.get(feedBuyRequestFixture().id)).toBe(before);
  });

  it.each([
    ['expired as of now', { expiresAt: NOW }, 'expired'],
    ['removed', { status: 'removed' as const }, 'removed'],
  ])('refuses a %s request', async (_label, overrides, status) => {
    const { close } = setUp(feedBuyRequestFixture(overrides));
    expect(await feedErrorOf(close())).toEqual([
      'FEED_BUY_REQUEST_ACTION_NOT_ALLOWED',
      { status, action: 'close' },
    ]);
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    const { close } = setUp();
    expect(await feedErrorOf(close('buyer-2'))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });
});
