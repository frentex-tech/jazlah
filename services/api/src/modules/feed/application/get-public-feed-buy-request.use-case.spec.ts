import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { feedBuyRequestTestKit, NOW } from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { GetPublicFeedBuyRequestUseCase } from './get-public-feed-buy-request.use-case';

const ID = '00000000-0000-4000-8000-0000000b0001';

function read(overrides: Partial<FeedBuyRequest> = {}, id = ID) {
  const kit = feedBuyRequestTestKit([feedBuyRequestFixture(overrides)]);
  return new GetPublicFeedBuyRequestUseCase(
    kit.requests,
    kit.names,
    kit.clock,
  ).execute(id);
}

describe('GetPublicFeedBuyRequestUseCase', () => {
  it('answers an open request', async () => {
    const view = await read();

    expect(view.status).toBe('open');
    expect(view.request.id).toBe(ID);
  });

  it.each([
    ['closed', { status: 'closed' }],
    ['removed', { status: 'removed', removedReasonCode: 'fraud' }],
    ['expired', { expiresAt: new Date(NOW.getTime() - 1000) }],
  ] as const)(
    'hides a %s request with its reason',
    async (reason, overrides) => {
      expect(await feedErrorOf(read(overrides))).toEqual([
        'FEED_BUY_REQUEST_NOT_FOUND',
        { reason },
      ]);
    },
  );

  it('gives reason null for a deactivated requester or an unknown id', async () => {
    const hidden = ['FEED_BUY_REQUEST_NOT_FOUND', { reason: null }];
    expect(await feedErrorOf(read({ requesterActive: false }))).toEqual(hidden);
    expect(
      await feedErrorOf(read({}, '00000000-0000-4000-8000-0000000b0009')),
    ).toEqual(hidden);
  });
});
