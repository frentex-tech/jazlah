import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { adminOccasionTestKit } from './admin-occasion-test-kit.fake';
import { RejectOccasionUseCase } from './reject-occasion.use-case';

const REASON = 'لا يتوفر العدد في هذا التاريخ';

function setup() {
  const kit = adminOccasionTestKit();
  const useCase = new RejectOccasionUseCase(
    kit.requests,
    kit.pickupPoints,
    kit.names,
    kit.customers,
    kit.transactions,
    kit.audit,
    kit.outbox,
    kit.clock,
  );
  return { kit, useCase };
}

async function codeOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
}

it('cancels a quoted request by admin with the reason, audited and notified', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(2);
  const view = await useCase.execute('admin-1', request.id, REASON);
  expect(view.request).toMatchObject({
    status: 'cancelled',
    cancelledBy: 'admin',
    cancelReason: REASON,
  });
  expect(view.request.events.at(-1)).toMatchObject({
    kind: 'rejected',
    actorType: 'admin',
    actorId: 'admin-1',
    note: REASON,
  });
  expect(kit.requests.locks).toEqual([request.id]);
  expect(kit.outbox.facts).toEqual([
    {
      key: `occasion-rejected:${request.id}`,
      topic: 'notifications.transactional',
      payload: {
        userId: 'customer-1',
        occasionRequestId: request.id,
        kind: 'occasion_rejected',
        number: 'OC-1001',
        reason: REASON,
      },
    },
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'occasions.request.rejected',
      entityId: request.id,
      metadata: { from: 'quoted', reason: REASON },
    }),
  ]);
});

it('refuses a cancelled request with OCCASION_ACTION_NOT_ALLOWED, and an unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  const request = await kit.open(8);
  await useCase.execute('admin-1', request.id, REASON);
  expect(await codeOf(useCase.execute('admin-1', request.id, REASON))).toEqual([
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    { status: 'cancelled', action: 'reject' },
  ]);
  expect(await codeOf(useCase.execute('admin-1', 'none', REASON))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
  expect(kit.outbox.facts).toHaveLength(1);
});
