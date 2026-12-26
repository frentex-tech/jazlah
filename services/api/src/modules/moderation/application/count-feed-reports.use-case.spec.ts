import { CountFeedReportsUseCase } from './count-feed-reports.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('counts per target type, actioned and dismissed as closed', async () => {
  const kit = moderationTestKit();
  const a = await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.report('buyer-2', 'listing', 'listing-1');
  await kit.report('buyer-1', 'conversation', 'conversation-1');
  await kit.reports.updateStatus(a.id, 'open', 'dismissed', kit.clock.now());
  expect(await new CountFeedReportsUseCase(kit.reports).execute()).toEqual({
    listing: { open: 1, in_review: 0, closed: 1 },
    buy_request: { open: 0, in_review: 0, closed: 0 },
    conversation: { open: 1, in_review: 0, closed: 0 },
  });
});
