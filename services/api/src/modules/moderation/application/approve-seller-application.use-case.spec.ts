import { ErrorCode } from '@common/errors/error-code.enum';
import { ApproveSellerApplicationUseCase } from './approve-seller-application.use-case';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';

function setup() {
  const kit = moderationTestKit();
  kit.applications.add('application-1', 'buyer-1', kit.clock.now());
  const useCase = new ApproveSellerApplicationUseCase(
    kit.applications,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

it('approves a pending application and makes the applicant a seller, audited and notified', async () => {
  const { kit, useCase } = setup();
  const view = await useCase.execute('admin-1', '203.0.113.7', 'application-1');
  expect(view.application).toMatchObject({
    status: 'approved',
    applicant: { isFeedSeller: true },
    decidedAt: kit.clock.now(),
    decidedBy: { id: 'admin-1' },
  });
  expect(view.allowedActions).toEqual([]);
  expect(kit.applications.locks).toEqual(['application-1']);
  expect(kit.log.steps.map((s) => [s.kind, s.subjectType])).toEqual([
    ['seller_approved', 'feed_seller_application'],
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.seller_application.approved',
      entityId: 'application-1',
      entityLabel: 'سلطان القحطاني',
      metadata: { userId: 'buyer-1' },
      ip: '203.0.113.7',
      before: { status: 'pending' },
      after: { status: 'approved' },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_seller_approved', actionId: 'step-1', to: 'buyer-1' },
  ]);
});

it('refuses a repeat with SELLER_APPLICATION_NOT_PENDING and an unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  await useCase.execute('admin-1', '203.0.113.7', 'application-1');
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'application-1')),
  ).toEqual([ErrorCode.SELLER_APPLICATION_NOT_PENDING, { status: 'approved' }]);
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'none')),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
  expect(kit.notices.sent).toHaveLength(1);
});
