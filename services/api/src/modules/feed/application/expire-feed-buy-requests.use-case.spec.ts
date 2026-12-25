import { feedBuyRequestFixture } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import { ExpireFeedBuyRequestsUseCase } from './expire-feed-buy-requests.use-case';
import { NOW, feedBuyRequestTestKit } from './feed-buy-request-test-kit.fake';

describe('ExpireFeedBuyRequestsUseCase', () => {
  it('writes expired on open requests past expiresAt, once', async () => {
    const due = feedBuyRequestFixture({ expiresAt: NOW });
    const later = feedBuyRequestFixture({
      id: '00000000-0000-4000-8000-0000000b0009',
    });
    const kit = feedBuyRequestTestKit([due, later]);
    const expire = new ExpireFeedBuyRequestsUseCase(kit.requests, kit.clock);

    expect(await expire.execute()).toBe(1);
    expect(await expire.execute()).toBe(0);
    expect(kit.requests.rows.get(due.id)?.status).toBe('expired');
    expect(kit.requests.rows.get(later.id)?.status).toBe('open');
  });
});
