import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import {
  BUYER,
  NOW,
  feedBuyRequestTestKit,
} from './feed-buy-request-test-kit.fake';
import { feedErrorOf } from './feed-listing-test-kit.fake';
import { GetMyFeedBuyRequestUseCase } from './get-my-feed-buy-request.use-case';
import { ListMyFeedBuyRequestsUseCase } from './list-my-feed-buy-requests.use-case';

const id = (n: number) => `00000000-0000-4000-8000-0000000b000${n}`;
const REQUESTS = [
  feedBuyRequestFixture({
    id: id(1),
    createdAt: new Date('2026-12-26T08:00:00.000Z'),
  }),
  feedBuyRequestFixture({
    id: id(2),
    createdAt: new Date('2026-12-26T07:00:00.000Z'),
    expiresAt: NOW,
  }),
  feedBuyRequestFixture({
    id: id(3),
    createdAt: new Date('2026-12-26T06:00:00.000Z'),
    status: 'removed',
    removedReasonCode: 'fraud',
  }),
  feedBuyRequestFixture({ id: id(4), requesterId: 'buyer-2' }),
];

function setUp() {
  const kit = feedBuyRequestTestKit(REQUESTS);
  return {
    list: new ListMyFeedBuyRequestsUseCase(
      kit.requests,
      kit.names,
      kit.sellers,
      kit.clock,
    ),
    get: new GetMyFeedBuyRequestUseCase(
      kit.requests,
      kit.names,
      kit.sellers,
      kit.clock,
    ),
  };
}

describe('ListMyFeedBuyRequestsUseCase', () => {
  it('lists only mine, newest first, statuses as of now', async () => {
    const page = await setUp().list.execute(BUYER, null, {
      cursor: null,
      limit: 20,
    });
    expect(page.items.map((item) => [item.request.id, item.status])).toEqual([
      [id(1), 'open'],
      [id(2), 'expired'],
      [id(3), 'removed'],
    ]);
  });

  it('filters by the status as of now', async () => {
    const { list } = setUp();
    const ids = async (status: 'open' | 'expired') =>
      (
        await list.execute(BUYER, status, { cursor: null, limit: 20 })
      ).items.map((item) => item.request.id);
    expect(await ids('open')).toEqual([id(1)]);
    expect(await ids('expired')).toEqual([id(2)]);
  });
});

describe('GetMyFeedBuyRequestUseCase', () => {
  it('reads my removed request', async () => {
    expect((await setUp().get.execute(id(3), BUYER)).status).toBe('removed');
  });

  it('answers NOT_FOUND for another customer’s request', async () => {
    expect(await feedErrorOf(setUp().get.execute(id(4), BUYER))).toEqual([
      'NOT_FOUND',
      undefined,
    ]);
  });
});
