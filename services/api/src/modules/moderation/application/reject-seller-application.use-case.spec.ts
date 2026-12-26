import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';
import { RejectSellerApplicationUseCase } from './reject-seller-application.use-case';

function setup() {
  const kit = moderationTestKit();
  kit.applications.add('application-1', 'buyer-1', kit.clock.now());
  const useCase = new RejectSellerApplicationUseCase(
    kit.applications,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

it('rejects a pending application with the reason and the trimmed note, audited and notified', async () => {
  const { kit, useCase } = setup();
  const view = await useCase.execute(
    'admin-1',
    '203.0.113.7',
    'application-1',
    {
      reasonCode: 'incomplete_info',
      note: ' صورة السجل غير واضحة ',
    },
  );
  expect(view.application).toMatchObject({
    status: 'rejected',
    rejectionReasonCode: 'incomplete_info',
    rejectionNote: 'صورة السجل غير واضحة',
    applicant: { isFeedSeller: false },
  });
  expect(view.allowedActions).toEqual([]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.seller_application.rejected',
      metadata: { userId: 'buyer-1', reason: 'incomplete_info' },
      ip: '203.0.113.7',
      before: { status: 'pending' },
      after: {
        status: 'rejected',
        reason: 'incomplete_info',
        note: 'صورة السجل غير واضحة',
      },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_seller_rejected', actionId: 'step-1', to: 'buyer-1' },
  ]);
});

it('requires a note with other (VALIDATION_FAILED)', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', 'application-1', {
        reasonCode: 'other',
        note: ' ',
      }),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'note', constraints: ['isNotEmpty'] }],
  ]);
});

it('refuses a decided application with SELLER_APPLICATION_NOT_PENDING and an unknown one with NOT_FOUND', async () => {
  const { useCase } = setup();
  const reason = { reasonCode: 'not_feed_business' as const, note: null };
  await useCase.execute('admin-1', '203.0.113.7', 'application-1', reason);
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', 'application-1', reason),
    ),
  ).toEqual([ErrorCode.SELLER_APPLICATION_NOT_PENDING, { status: 'rejected' }]);
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', 'none', reason)),
  ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});
