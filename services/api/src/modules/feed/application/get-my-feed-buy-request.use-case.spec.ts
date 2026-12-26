import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import type { FeedBuyRequestStatus } from '../domain/feed-buy-request-status.type';
import { BUYER, feedBuyRequestTestKit } from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { GetMyFeedBuyRequestUseCase } from './get-my-feed-buy-request.use-case';

const ID = '00000000-0000-4000-8000-0000000b0001';

function setUp(status: FeedBuyRequestStatus = 'open', banned = false) {
  const kit = feedBuyRequestTestKit([
    feedBuyRequestFixture({
      status,
      removedReasonCode: status === 'removed' ? 'fraud' : null,
    }),
  ]);
  if (banned) kit.sellers.banned.add(BUYER);
  return new GetMyFeedBuyRequestUseCase(
    kit.requests,
    kit.names,
    kit.sellers,
    kit.clock,
  );
}

describe('GetMyFeedBuyRequestUseCase', () => {
  it.each(['open', 'closed', 'removed'] as const)(
    'answers the owner a %s request',
    async (status) => {
      const view = await setUp(status).execute(ID, BUYER);

      expect(view.status).toBe(status);
      expect(view.request.id).toBe(ID);
    },
  );

  it('offers a banned owner only close on an open request (K-11)', async () => {
    expect((await setUp().execute(ID, BUYER)).allowedActions).toEqual([
      'edit',
      'close',
    ]);
    expect(
      (await setUp('open', true).execute(ID, BUYER)).allowedActions,
    ).toEqual(['close']);
  });

  it("answers NOT_FOUND for another customer's request", async () => {
    expect(await feedErrorOf(setUp().execute(ID, 'buyer-2'))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });

  it('answers NOT_FOUND for an unknown id', async () => {
    expect(
      await feedErrorOf(
        setUp().execute('00000000-0000-4000-8000-0000000b0009', BUYER),
      ),
    ).toEqual(['NOT_FOUND', undefined]);
  });
});
