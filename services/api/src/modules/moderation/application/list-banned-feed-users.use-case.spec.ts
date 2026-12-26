import { ListBannedFeedUsersUseCase } from './list-banned-feed-users.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('lists only banned users, newest ban first', async () => {
  const kit = moderationTestKit();
  const ban = (id: string, at: string) =>
    kit.bans.ban(id, {
      reason: 'x',
      actorId: 'admin-1',
      reportId: null,
      at: new Date(at),
    });
  await ban('seller-1', '2026-12-27T06:00:00.000Z');
  await ban('buyer-2', '2026-12-27T07:00:00.000Z');
  const page = await new ListBannedFeedUsersUseCase(kit.bans).execute(
    {},
    { cursor: null, limit: 20 },
  );
  expect(page.items.map((u) => u.id)).toEqual(['buyer-2', 'seller-1']);
});
