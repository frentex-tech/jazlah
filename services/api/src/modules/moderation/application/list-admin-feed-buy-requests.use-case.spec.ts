import { ListAdminFeedBuyRequestsUseCase } from './list-admin-feed-buy-requests.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('lists buy requests with their open reports; reported=true keeps the reported ones', async () => {
  const kit = moderationTestKit();
  kit.buyRequest('request-1', 'open');
  kit.buyRequest('request-2', 'closed', new Date('2026-12-27T05:00:00.000Z'));
  await kit.report('buyer-1', 'buy_request', 'request-1');
  const useCase = new ListAdminFeedBuyRequestsUseCase(kit.queries, kit.reports);
  const page = { cursor: null, limit: 20 };
  expect(
    (await useCase.execute({ statuses: ['open', 'closed'] }, page)).items.map(
      (i) => [i.post.id, i.openReports],
    ),
  ).toEqual([
    ['request-1', 1],
    ['request-2', 0],
  ]);
  expect(
    (await useCase.execute({ reported: true }, page)).items.map(
      (i) => i.post.id,
    ),
  ).toEqual(['request-1']);
});
