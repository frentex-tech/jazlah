import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';
import { RestoreFeedPostUseCase } from './restore-feed-post.use-case';

const LISTING = { type: 'feed_listing', id: 'listing-1' } as const;

function setup() {
  const kit = moderationTestKit();
  const useCase = new RestoreFeedPostUseCase(
    kit.posts,
    kit.log,
    kit.notices,
    kit.audit,
    kit.transactions,
    kit.clock,
  );
  const remove = () =>
    kit.posts.remove(LISTING, {
      reasonCode: 'fraud',
      note: null,
      actorId: 'admin-1',
      at: kit.clock.now(),
    });
  return { kit, useCase, remove };
}

it('restores a removed listing to active; closed reports stay closed; audited and notified', async () => {
  const { kit, useCase, remove } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  await kit.reports.closeOpenAbout(LISTING, 'seller-1', null, kit.clock.now());
  await remove();
  const stored = await useCase.execute('admin-1', '203.0.113.7', LISTING);
  expect(stored.status).toBe('active');
  expect((await kit.reports.find(report.id))?.status).toBe('actioned');
  expect(kit.log.steps.map((s) => s.kind)).toEqual(['post_restored']);
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.listing.restored',
      metadata: { from: 'removed', to: 'active' },
      ip: '203.0.113.7',
      before: { status: 'removed' },
      after: { status: 'active' },
    }),
  ]);
  expect(kit.notices.sent).toEqual([
    { kind: 'feed_listing_restored', actionId: 'step-1', to: 'seller-1' },
  ]);
});

it('lands on expired when expiresAt has passed', async () => {
  const { kit, useCase, remove } = setup();
  await remove();
  kit.posts.expired.add('listing-1');
  expect(
    (await useCase.execute('admin-1', '203.0.113.7', LISTING)).status,
  ).toBe('expired');
});

it('refuses a post that is not removed with LISTING_ACTION_NOT_ALLOWED, a deleted or unknown one with NOT_FOUND', async () => {
  const { kit, useCase } = setup();
  expect(
    await codeOf(useCase.execute('admin-1', '203.0.113.7', LISTING)),
  ).toEqual([
    ErrorCode.LISTING_ACTION_NOT_ALLOWED,
    { status: 'active', action: 'restore' },
  ]);
  kit.posts.posts = kit.posts.posts.map((p) =>
    p.id === 'listing-1' ? { ...p, status: 'deleted' } : p,
  );
  for (const ref of [
    LISTING,
    { type: 'feed_buy_request' as const, id: 'none' },
  ])
    expect(
      await codeOf(useCase.execute('admin-1', '203.0.113.7', ref)),
    ).toEqual([ErrorCode.NOT_FOUND, undefined]);
});
