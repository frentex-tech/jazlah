import { CountAdminFeedListingsUseCase } from './count-admin-feed-listings.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('adds the reported listings to feed’s counts', async () => {
  const kit = moderationTestKit();
  kit.queries.listingCounts = {
    published: 3,
    removedOrBanned: 1,
    active: 2,
    paused: 1,
    expired: 0,
    removed: 1,
  };
  await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.report('buyer-2', 'listing', 'listing-1');
  expect(
    await new CountAdminFeedListingsUseCase(kit.queries, kit.reports).execute(),
  ).toEqual({
    reported: 1,
    published: 3,
    removedOrBanned: 1,
    active: 2,
    paused: 1,
    expired: 0,
    removed: 1,
  });
});
