import { ErrorCode } from '@common/errors/error-code.enum';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import { FeedEligibility } from './feed-eligibility';

describe('FeedEligibility.assertNotBanned', () => {
  it('passes a user in good standing and refuses a feed-banned one with FEED_BANNED', async () => {
    const eligibility = new FeedEligibility(
      new InMemoryFeedSellers(new Set(), new Set(['banned-1'])),
    );
    await expect(
      eligibility.assertNotBanned('user-1'),
    ).resolves.toBeUndefined();
    await expect(eligibility.assertNotBanned('banned-1')).rejects.toMatchObject(
      {
        code: ErrorCode.FEED_BANNED,
      },
    );
  });
});
