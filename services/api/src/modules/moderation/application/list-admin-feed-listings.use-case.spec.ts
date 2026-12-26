import { ListAdminFeedListingsUseCase } from './list-admin-feed-listings.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('lists listings with their open reports; reported=true keeps the reported ones', async () => {
  const kit = moderationTestKit();
  kit.listing('listing-1', 'active');
  kit.listing('listing-2', 'paused', new Date('2026-12-27T05:00:00.000Z'));
  await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.report('buyer-2', 'conversation', 'conversation-1');
  const useCase = new ListAdminFeedListingsUseCase(kit.queries, kit.reports);
  const page = { cursor: null, limit: 20 };
  expect(
    (await useCase.execute({}, page)).items.map((i) => [
      i.post.id,
      i.openReports,
    ]),
  ).toEqual([
    ['listing-1', 2],
    ['listing-2', 0],
  ]);
  expect(
    (await useCase.execute({ reported: true }, page)).items.map(
      (i) => i.post.id,
    ),
  ).toEqual(['listing-1']);
  expect(kit.queries.filters).toEqual([
    { ids: undefined },
    { ids: ['listing-1'] },
  ]);
});
