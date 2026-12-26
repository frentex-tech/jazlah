import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';
import { RemoveFeedPostUseCase } from './remove-feed-post.use-case';

const LISTING = { type: 'feed_listing', id: 'listing-1' } as const;
const REQUEST = { type: 'feed_buy_request', id: 'request-1' } as const;

function setup() {
  const kit = moderationTestKit();
  const useCase = new RemoveFeedPostUseCase(
    kit.posts,
    kit.reports,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  return { kit, useCase };
}

it('removes a listing, closing every open report about it (conversation reports included), audited and notified', async () => {
  const { kit, useCase } = setup();
  const listingReport = await kit.report('buyer-1', 'listing', 'listing-1');
  const chatReport = await kit.report(
    'buyer-1',
    'conversation',
    'conversation-1',
  );
  const stored = await useCase.execute('admin-1', '203.0.113.7', LISTING, {
    reasonCode: 'misleading',
    note: ' السعر لا يطابق الوصف ',
  });
  expect(stored.status).toBe('removed');
  expect(kit.posts.removals).toEqual([
    {
      reasonCode: 'misleading',
      note: 'السعر لا يطابق الوصف',
      actorId: 'admin-1',
      at: kit.clock.now(),
    },
  ]);
  for (const id of [listingReport.id, chatReport.id])
    expect((await kit.reports.find(id))?.status).toBe('actioned');
  expect(kit.log.steps.map((s) => [s.kind, s.reportId, s.note])).toEqual([
    ['post_removed', null, 'السعر لا يطابق الوصف'],
    ['closed_by_cascade', listingReport.id, 'remove'],
    ['closed_by_cascade', chatReport.id, 'remove'],
  ]);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.listing.removed',
      entityLabel: 'علف ماشية حلّاب',
      metadata: { reason: 'misleading', from: 'active', to: 'removed' },
      ip: '203.0.113.7',
      before: { status: 'active' },
      after: {
        status: 'removed',
        reason: 'misleading',
        note: 'السعر لا يطابق الوصف',
      },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_listing_removed', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('removes a buy request under its own audit action', async () => {
  const { kit, useCase } = setup();
  await useCase.execute('admin-1', '203.0.113.7', REQUEST, {
    reasonCode: 'duplicate',
    note: null,
  });
  expect(kit.audit.rows[0]).toMatchObject({
    action: 'feed.buy_request.removed',
    entity: 'feed_buy_request',
  });
});

it('refuses a removed post with LISTING_ACTION_NOT_ALLOWED, a deleted or unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  const reason = { reasonCode: 'fraud' as const, note: null };
  await useCase.execute('admin-1', '203.0.113.7', LISTING, reason);
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', LISTING, reason)),
  ).toEqual([
    ErrorCode.LISTING_ACTION_NOT_ALLOWED,
    { status: 'removed', action: 'remove' },
  ]);
  kit.posts.posts = kit.posts.posts.map((p) =>
    p.id === 'request-1' ? { ...p, status: 'deleted' } : p,
  );
  for (const ref of [REQUEST, { type: 'feed_listing' as const, id: 'none' }])
    expect(
      await codeOf(useCase.execute('admin-1', '203.0.113.7', ref, reason)),
    ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});

it('requires a note with other (VALIDATION_FAILED)', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(
      useCase.execute('admin-1', '203.0.113.7', LISTING, {
        reasonCode: 'other',
        note: null,
      }),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'note', constraints: ['isNotEmpty'] }],
  ]);
});
