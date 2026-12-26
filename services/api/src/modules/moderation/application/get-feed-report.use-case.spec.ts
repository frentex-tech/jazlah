import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { GetFeedReportUseCase } from './get-feed-report.use-case';
import { moderationTestKit } from './moderation-test-kit.fake';

it('shows an open report with names, the earlier reports against the user and every way out', async () => {
  const kit = moderationTestKit();
  await kit.report('buyer-2', 'listing', 'listing-1');
  kit.clock.set(new Date('2026-12-27T07:00:00.000Z'));
  const report = await kit.report('buyer-1', 'conversation', 'conversation-1');
  const view = await new GetFeedReportUseCase(
    kit.reports,
    kit.log,
    kit.posts,
  ).execute(report.id);
  expect(view).toMatchObject({
    report: {
      number: 2002,
      reporter: { id: 'buyer-1', name: 'سلطان القحطاني' },
      reportedUser: { id: 'seller-1', feedBanned: false },
    },
    contextStatus: 'active',
    previousReports: 1,
    actions: [],
    allowedActions: ['remove_content', 'warn', 'ban', 'dismiss'],
  });
});

it('does not offer remove_content once the post is gone, nor ban for a banned user', async () => {
  const kit = moderationTestKit();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  kit.posts.posts = kit.posts.posts.map((p) =>
    p.id === 'listing-1' ? { ...p, status: 'deleted' } : p,
  );
  await kit.bans.ban('seller-1', {
    reason: 'x',
    actorId: 'admin-1',
    reportId: null,
    at: kit.clock.now(),
  });
  const view = await new GetFeedReportUseCase(
    kit.reports,
    kit.log,
    kit.posts,
  ).execute(report.id);
  expect(view.allowedActions).toEqual(['warn', 'dismiss']);
});

it('does not offer remove_content on a seller’s conversation report against the buyer', async () => {
  const kit = moderationTestKit();
  const report = await kit.report(
    'seller-1',
    'conversation',
    'conversation-1',
    { reportedUserId: 'buyer-1' },
  );
  const view = await new GetFeedReportUseCase(
    kit.reports,
    kit.log,
    kit.posts,
  ).execute(report.id);
  expect(view.allowedActions).toEqual(['warn', 'ban', 'dismiss']);
});

it('answers NOT_FOUND for an unknown report', async () => {
  const kit = moderationTestKit();
  expect(
    await codeOf(
      new GetFeedReportUseCase(kit.reports, kit.log, kit.posts).execute('none'),
    ),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});
