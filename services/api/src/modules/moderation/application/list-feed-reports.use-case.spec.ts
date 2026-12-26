import { ListFeedReportsUseCase } from './list-feed-reports.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('filters by tab and finds a report by its number in Arabic digits with #', async () => {
  const kit = moderationTestKit();
  const useCase = new ListFeedReportsUseCase(kit.reports, kit.queries);
  const first = await kit.report('buyer-1', 'listing', 'listing-1');
  kit.clock.set(new Date('2026-12-27T07:00:00.000Z'));
  await kit.report('buyer-2', 'conversation', 'conversation-1');
  await kit.reports.updateStatus(
    first.id,
    'open',
    'dismissed',
    kit.clock.now(),
  );
  const page = { cursor: null, limit: 20 };
  expect(
    (await useCase.execute({ status: 'closed' }, page)).items.map(
      (r) => r.number,
    ),
  ).toEqual([2001]);
  expect(
    (await useCase.execute({ q: '#٢٠٠٢' }, page)).items.map((r) => r.number),
  ).toEqual([2002]);
  expect((await useCase.execute({}, page)).items.map((r) => r.number)).toEqual([
    2002, 2001,
  ]);
});

it('turns the city into the posts feed finds there', async () => {
  const kit = moderationTestKit();
  const seen: unknown[] = [];
  kit.queries.cities.set('الخرج', [{ type: 'feed_listing', id: 'listing-1' }]);
  const useCase = new ListFeedReportsUseCase(
    {
      list: (filter, page) => (
        seen.push(filter),
        kit.reports.list(filter, page)
      ),
    },
    kit.queries,
  );
  await useCase.execute({ city: 'الخرج' }, { cursor: null, limit: 20 });
  expect(seen).toEqual([
    {
      contexts: [{ type: 'feed_listing', id: 'listing-1' }],
      search: undefined,
    },
  ]);
});
