import { ErrorCode } from '@common/errors/error-code.enum';
import { BanFeedUserUseCase } from './ban-feed-user.use-case';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';

function setup() {
  const kit = moderationTestKit();
  const useCase = new BanFeedUserUseCase(
    kit.bans,
    kit.reports,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

it('bans without a report, closing every open report against the user', async () => {
  const { kit, useCase } = setup();
  const open = await kit.report('buyer-1', 'listing', 'listing-1');
  const state = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    'seller-1',
    '  احتيال متكرر ',
  );
  expect(state).toMatchObject({
    feedBanned: true,
    feedBanReason: 'احتيال متكرر',
    feedBannedAt: kit.clock.now(),
    reportId: null,
  });
  expect((await kit.reports.find(open.id))?.status).toBe('actioned');
  expect(kit.log.steps.map((s) => [s.kind, s.reportId, s.note])).toEqual([
    ['user_banned', null, 'احتيال متكرر'],
    ['closed_by_cascade', open.id, 'ban'],
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.user.banned',
      entity: 'user',
      entityLabel: 'مؤسسة السهل للأعلاف',
      metadata: { reason: 'احتيال متكرر' },
      ip: '203.0.113.7',
      after: { reason: 'احتيال متكرر' },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_banned', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('refuses a banned user with FEED_BAN_UNCHANGED and an unknown one with NOT_FOUND', async () => {
  const { useCase } = setup();
  await useCase.execute('admin-1', '203.0.113.7', 'seller-1', 'سبب');
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'seller-1', 'سبب')),
  ).toEqual([ErrorCode.FEED_BAN_UNCHANGED, { feedBanned: true }]);
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'admin-1', 'سبب')),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});

it('refuses an empty or too long reason with VALIDATION_FAILED', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'seller-1', '   ')),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'reason', constraints: ['isNotEmpty'] }],
  ]);
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', 'seller-1', 'x'.repeat(501)),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'reason', constraints: ['maxLength'] }],
  ]);
});
