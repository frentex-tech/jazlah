import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';
import { UnbanFeedUserUseCase } from './unban-feed-user.use-case';

function setup() {
  const kit = moderationTestKit();
  const useCase = new UnbanFeedUserUseCase(
    kit.bans,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

it('lifts a ban, clearing its fields, audited and notified; closed reports stay closed', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.reports.updateStatus(
    report.id,
    'open',
    'actioned',
    kit.clock.now(),
  );
  await kit.bans.ban('seller-1', {
    reason: 'احتيال',
    actorId: 'admin-1',
    reportId: report.id,
    at: kit.clock.now(),
  });
  const state = await useCase.execute('admin-1', '203.0.113.7', 'seller-1');
  expect(state).toMatchObject({
    feedBanned: false,
    feedBannedAt: null,
    feedBanReason: null,
    bannedBy: null,
    reportId: null,
  });
  expect((await kit.reports.find(report.id))?.status).toBe('actioned');
  expect(kit.log.steps.map((s) => s.kind)).toEqual(['user_unbanned']);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.user.unbanned',
      entityId: 'seller-1',
      metadata: {},
      ip: '203.0.113.7',
      before: { reason: 'احتيال' },
      after: { reason: null },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_unbanned', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('refuses a user who is not banned with FEED_BAN_UNCHANGED and an unknown one with NOT_FOUND', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'seller-1')),
  ).toEqual([ErrorCode.FEED_BAN_UNCHANGED, { feedBanned: false }]);
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'none')),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});
