import { ErrorCode } from '@common/errors/error-code.enum';
import type { ReportActionInput } from '../domain/report-action-input.type';
import { ActOnFeedReportUseCase } from './act-on-feed-report.use-case';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';

function setup() {
  const kit = moderationTestKit();
  const useCase = new ActOnFeedReportUseCase(
    kit.reports,
    kit.log,
    kit.posts,
    kit.bans,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

const act = (
  action: ReportActionInput['action'],
  over: Partial<ReportActionInput> = {},
): ReportActionInput => ({ action, reasonCode: null, note: null, ...over });

it('removes a conversation report’s context post, moves it to in_review and closes the other reports on the post', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'conversation', 'conversation-1');
  const other = await kit.report('buyer-2', 'listing', 'listing-1');
  const view = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    report.id,
    act('remove_content', { reasonCode: 'fraud' }),
  );
  expect(view.report.status).toBe('in_review');
  expect(view.contextStatus).toBe('removed');
  expect(view.allowedActions).toEqual(['warn', 'ban', 'close']);
  expect(
    (await kit.posts.find({ type: 'feed_listing', id: 'listing-1' }))?.status,
  ).toBe('removed');
  expect(kit.posts.locks).toEqual(['listing-1']);
  expect((await kit.reports.find(other.id))?.status).toBe('actioned');
  expect(
    kit.log.steps.map((s) => [s.kind, s.reportId, s.causedById, s.note]),
  ).toEqual([
    ['post_removed', report.id, null, null],
    ['closed_by_cascade', other.id, 'step-1', 'remove #2001'],
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.listing.removed',
      entityId: 'listing-1',
      metadata: {
        reason: 'fraud',
        reportId: report.id,
        from: 'active',
        to: 'removed',
      },
      ip: '203.0.113.7',
      before: { status: 'active' },
      after: {
        status: 'removed',
        reason: 'fraud',
        note: null,
        reportNumber: '#2001',
      },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_listing_removed', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('keeps a harassment report against a buyer on the removed post open (the cascade is the owner’s reports only)', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-2', 'listing', 'listing-1');
  const harassment = await kit.report(
    'seller-1',
    'conversation',
    'conversation-1',
    { reportedUserId: 'buyer-1' },
  );
  await useCase.execute(
    'admin-1',
    '203.0.113.7',
    report.id,
    act('remove_content', { reasonCode: 'fraud' }),
  );
  expect((await kit.reports.find(harassment.id))?.status).toBe('open');
  expect(kit.log.steps.map((s) => s.kind)).toEqual(['post_removed']);
});

it('refuses remove_content on a seller’s conversation report against the buyer, changing nothing', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report(
    'seller-1',
    'conversation',
    'conversation-1',
    { reportedUserId: 'buyer-1' },
  );
  expect(
    await codeOf(
      useCase.execute(
        'admin-1',
        '203.0.113.7',
        report.id,
        act('remove_content', { reasonCode: 'fraud' }),
      ),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'open', action: 'remove_content' },
  ]);
  expect(
    (await kit.posts.find({ type: 'feed_listing', id: 'listing-1' }))?.status,
  ).toBe('active');
  expect((await kit.reports.find(report.id))?.status).toBe('open');
  expect(kit.log.steps).toEqual([]);
});

it('answers NOT_FOUND, changing nothing, for a ban of a user gone and a removal of a post gone', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  kit.bans.users = kit.bans.users.filter((u) => u.id !== 'seller-1');
  kit.posts.posts = kit.posts.posts.filter((p) => p.id !== 'listing-1');
  for (const input of [
    act('ban', { note: 'x' }),
    act('remove_content', { reasonCode: 'fraud' }),
  ])
    expect(
      await codeOf(useCase.execute('admin-1', '203.0.113.7', report.id, input)),
    ).toEqual([ErrorCode.NOT_FOUND, undefined]);
  expect((await kit.reports.find(report.id))?.status).toBe('open');
  expect(kit.log.steps).toEqual([]);
});

it('warns once: in_review, feed_warning to the reported user, then warn is no longer offered', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  const view = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    report.id,
    act('warn', { note: ' أول تنبيه ' }),
  );
  expect(view.report.status).toBe('in_review');
  expect(view.allowedActions).toEqual(['remove_content', 'ban', 'close']);
  expect(view.actions).toEqual([
    expect.objectContaining({
      kind: 'report_warned',
      note: 'أول تنبيه',
      actor: { id: 'admin-1', name: 'عبدالرحمن' },
    }),
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.report.warned',
      entityLabel: '#2001',
      metadata: { note: 'أول تنبيه' },
      ip: '203.0.113.7',
      before: { status: 'open' },
      after: { status: 'in_review', note: 'أول تنبيه' },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_warning', actionId: 'step-1', to: 'seller-1' },
  ]);
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', report.id, act('warn')),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'in_review', action: 'warn' },
  ]);
});

it('bans the reported user with this report, closes it and every other open report against them', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  const other = await kit.report('buyer-2', 'conversation', 'conversation-1', {
    reportedUserId: 'seller-1',
  });
  const view = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    report.id,
    act('ban', { note: 'احتيال متكرر' }),
  );
  expect(view.report).toMatchObject({
    status: 'actioned',
    closedAt: kit.clock.now(),
  });
  expect(view.report.reportedUser.feedBanned).toBe(true);
  expect(view.allowedActions).toEqual([]);
  expect(await kit.bans.find('seller-1')).toMatchObject({
    feedBanned: true,
    feedBanReason: 'احتيال متكرر',
    reportId: report.id,
    bannedBy: { id: 'admin-1', name: 'عبدالرحمن' },
  });
  expect(kit.bans.locks).toEqual(['seller-1']);
  expect((await kit.reports.find(other.id))?.status).toBe('actioned');
  expect(kit.log.steps.map((s) => [s.kind, s.reportId, s.note])).toEqual([
    ['user_banned', report.id, 'احتيال متكرر'],
    ['closed_by_cascade', other.id, 'ban #2001'],
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.user.banned',
      entityId: 'seller-1',
      metadata: { reason: 'احتيال متكرر', reportId: report.id },
      ip: '203.0.113.7',
      after: { reason: 'احتيال متكرر', reportNumber: '#2001' },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_banned', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('dismisses an open report and closes an in_review one, audited without a notice', async () => {
  const { kit, useCase } = setup();
  const open = await kit.report('buyer-1', 'listing', 'listing-1');
  const dismissed = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    open.id,
    act('dismiss'),
  );
  expect(dismissed.report.status).toBe('dismissed');
  kit.clock.set(new Date('2026-12-27T07:00:00.000Z'));
  const second = await kit.report('buyer-2', 'listing', 'listing-1');
  await useCase.execute('admin-1', '203.0.113.7', second.id, act('warn'));
  const closed = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    second.id,
    act('close', { note: 'تم' }),
  );
  expect(closed.report.status).toBe('actioned');
  expect(kit.audit.rows.map((r) => r.action)).toEqual([
    'feed.report.dismissed',
    'feed.report.warned',
    'feed.report.closed',
  ]);
  expect(kit.notices.sent.map((n) => n.kind)).toEqual(['feed_warning']);
  expect(closed.previousReports).toBe(1);
});

it('refuses an action the status does not allow, and any action on a closed report', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', report.id, act('close')),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'open', action: 'close' },
  ]);
  await useCase.execute('admin-1', '203.0.113.7', report.id, act('dismiss'));
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', report.id, act('warn')),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'dismissed', action: 'warn' },
  ]);
});

it('refuses a ban of a user banned meanwhile with REPORT_ACTION_NOT_ALLOWED', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.bans.ban('seller-1', {
    reason: 'x',
    actorId: 'admin-1',
    reportId: null,
    at: kit.clock.now(),
  });
  expect(
    await codeOf(
      useCase.execute(
        'admin-1',
        '203.0.113.7',
        report.id,
        act('ban', { note: 'x' }),
      ),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'open', action: 'ban' },
  ]);
});

it('refuses a removal of a post removed since the GET with LISTING_ACTION_NOT_ALLOWED, changing nothing', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.posts.remove(
    { type: 'feed_listing', id: 'listing-1' },
    {
      reasonCode: 'fraud',
      note: null,
      actorId: 'admin-1',
      at: kit.clock.now(),
    },
  );
  expect(
    await codeOf(
      useCase.execute(
        'admin-1',
        '203.0.113.7',
        report.id,
        act('remove_content', { reasonCode: 'fraud' }),
      ),
    ),
  ).toEqual([
    ErrorCode.LISTING_ACTION_NOT_ALLOWED,
    { status: 'removed', action: 'remove' },
  ]);
  expect((await kit.reports.find(report.id))?.status).toBe('open');
  expect(kit.log.steps).toEqual([]);
});

it('answers REPORT_ACTION_NOT_ALLOWED when the conditional update loses a race', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  kit.reports.updateStatus = () => Promise.resolve(null);
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', report.id, act('dismiss')),
    ),
  ).toEqual([
    ErrorCode.REPORT_ACTION_NOT_ALLOWED,
    { status: 'open', action: 'dismiss' },
  ]);
});

it('answers NOT_FOUND for an unknown report and VALIDATION_FAILED for a bad body', async () => {
  const { kit, useCase } = setup();
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', 'none', act('dismiss')),
    ),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', report.id, act('ban')),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'note', constraints: ['isNotEmpty'] }],
  ]);
  expect(
    await codeOf(
      useCase.execute(
        'admin-1',
        '203.0.113.7',
        report.id,
        act('remove_content', { reasonCode: 'spam' }),
      ),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'reasonCode', constraints: ['isIn'] }],
  ]);
});
