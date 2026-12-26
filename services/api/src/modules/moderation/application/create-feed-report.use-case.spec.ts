import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { CreateFeedReportUseCase } from './create-feed-report.use-case';
import {
  MODERATION_KIT_NOW,
  moderationTestKit,
} from './moderation-test-kit.fake';

function setup() {
  const kit = moderationTestKit();
  const useCase = new CreateFeedReportUseCase(
    kit.reports,
    kit.posts,
    kit.chat,
    kit.clock,
  );
  return { kit, useCase };
}

const report = (
  targetType: 'listing' | 'buy_request' | 'conversation',
  targetId: string,
  reporterId = 'buyer-1',
  note: string | null = null,
) => ({ reporterId, targetType, targetId, reason: 'fraud' as const, note });

it('reports a listing: its seller is reported, the title is the snapshot, the note trimmed', async () => {
  const { useCase } = setup();
  const { report: stored, created } = await useCase.execute(
    report('listing', 'listing-1', 'buyer-1', '  السعر مضلل  '),
  );
  expect(created).toBe(true);
  expect(stored).toMatchObject({
    number: 2001,
    status: 'open',
    reportedUserId: 'seller-1',
    note: 'السعر مضلل',
    context: { type: 'feed_listing', id: 'listing-1' },
    contextTitle: 'علف ماشية حلّاب',
    createdAt: MODERATION_KIT_NOW,
  });
});

it('reports a buy request: its owner is reported, with the card title', async () => {
  const { useCase } = setup();
  const { report: stored } = await useCase.execute(
    report('buy_request', 'request-1'),
  );
  expect(stored).toMatchObject({
    reportedUserId: 'buyer-2',
    context: { type: 'feed_buy_request', id: 'request-1' },
    contextTitle: 'مطلوب 5 طن برسيم',
  });
});

it('reports a conversation: the other participant, about its post', async () => {
  const { useCase } = setup();
  const { report: stored } = await useCase.execute(
    report('conversation', 'conversation-1', 'seller-1'),
  );
  expect(stored).toMatchObject({
    targetId: 'conversation-1',
    reportedUserId: 'buyer-1',
    context: { type: 'feed_listing', id: 'listing-1' },
  });
});

it('answers the open report again on a double submit, and makes a new one once it is closed', async () => {
  const { kit, useCase } = setup();
  const first = await useCase.execute(report('listing', 'listing-1'));
  const again = await useCase.execute(report('listing', 'listing-1'));
  expect(again).toEqual({ report: first.report, created: false });
  await kit.reports.updateStatus(
    first.report.id,
    'open',
    'dismissed',
    kit.clock.now(),
  );
  expect((await useCase.execute(report('listing', 'listing-1'))).created).toBe(
    true,
  );
});

it('lets a banned reporter report', async () => {
  const { kit, useCase } = setup();
  kit.bans.users = kit.bans.users.map((u) =>
    u.id === 'buyer-1' ? { ...u, feedBanned: true } : u,
  );
  expect((await useCase.execute(report('listing', 'listing-1'))).created).toBe(
    true,
  );
});

it('refuses your own post with REPORT_OWN_CONTENT', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(useCase.execute(report('listing', 'listing-1', 'seller-1'))),
  ).toEqual([ErrorCode.REPORT_OWN_CONTENT, undefined]);
});

it('answers NOT_FOUND for a post that is missing or not visible to the caller', async () => {
  const { kit, useCase } = setup();
  expect(await codeOf(useCase.execute(report('listing', 'none')))).toEqual([
    ErrorCode.NOT_FOUND,
    undefined,
  ]);
  kit.posts.hiddenOwners.add('seller-1');
  expect(await codeOf(useCase.execute(report('listing', 'listing-1')))).toEqual(
    [ErrorCode.NOT_FOUND, undefined],
  );
});

it('answers NOT_FOUND for a conversation the caller is not in, or that does not exist', async () => {
  const { useCase } = setup();
  for (const work of [
    useCase.execute(report('conversation', 'conversation-1', 'buyer-2')),
    useCase.execute(report('conversation', 'none')),
  ])
    expect(await codeOf(work)).toEqual([ErrorCode.NOT_FOUND, undefined]);
});

it('refuses a note over 500 characters with VALIDATION_FAILED', async () => {
  const { useCase } = setup();
  expect(
    await codeOf(
      useCase.execute(
        report('listing', 'listing-1', 'buyer-1', 'x'.repeat(501)),
      ),
    ),
  ).toEqual([
    ErrorCode.VALIDATION_FAILED,
    [{ field: 'note', constraints: ['maxLength'] }],
  ]);
});
