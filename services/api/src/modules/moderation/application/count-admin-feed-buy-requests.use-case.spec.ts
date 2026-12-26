import { CountAdminFeedBuyRequestsUseCase } from './count-admin-feed-buy-requests.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('adds the reported buy requests to feed’s counts', async () => {
  const kit = moderationTestKit();
  kit.queries.buyRequestCounts = {
    open: 34,
    closed: 10,
    expired: 6,
    removed: 2,
  };
  await kit.report('buyer-1', 'buy_request', 'request-1');
  expect(
    await new CountAdminFeedBuyRequestsUseCase(
      kit.queries,
      kit.reports,
    ).execute(),
  ).toEqual({
    reported: 1,
    open: 34,
    closed: 10,
    expired: 6,
    removed: 2,
  });
});
