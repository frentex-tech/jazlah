import { ErrorCode } from '@common/errors/error-code.enum';
import { codeOf } from './code-of.fake';
import { moderationTestKit } from './moderation-test-kit.fake';
import { ReadFeedReportTranscriptUseCase } from './read-feed-report-transcript.use-case';

function setup() {
  const kit = moderationTestKit();
  const message = (id: string, at: string) => ({
    conversationId: 'conversation-1',
    id,
    senderId: 'seller-1',
    type: 'text' as const,
    body: 'حوّل عربونًا قبل الشحن',
    image: null,
    readAt: null,
    createdAt: new Date(at),
  });
  kit.chat.messages.push(
    message('m-1', '2026-12-27T06:02:00.000Z'),
    message('m-2', '2026-12-27T06:30:00.000Z'),
  );
  return {
    kit,
    useCase: new ReadFeedReportTranscriptUseCase(
      kit.reports,
      kit.chat,
      kit.audit,
    ),
  };
}

it('reads the messages up to the report, audited per page with the cursor', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'conversation', 'conversation-1');
  const view = await useCase.execute('admin-1', '203.0.113.7', report.id, {
    cursor: null,
    limit: 20,
  });
  expect(view.conversationId).toBe('conversation-1');
  expect(view.participants.map((p) => p.id)).toEqual(['buyer-1', 'seller-1']);
  expect(view.page.items.map((m) => m.id)).toEqual(['m-1']);
  expect(kit.chat.queries[0]?.until).toEqual(report.createdAt);
  const cursor = { createdAt: new Date('2026-12-27T06:02:00.000Z'), id: 'm-1' };
  await useCase.execute('admin-1', '203.0.113.7', report.id, {
    cursor,
    limit: 20,
  });
  expect(kit.audit.rows).toEqual([
    expect.objectContaining({
      action: 'feed.conversation.transcript_viewed',
      entity: 'conversation',
      entityId: 'conversation-1',
      entityLabel: '#2001',
      metadata: { reportId: report.id, reportNumber: 2001, cursor: null },
      ip: '203.0.113.7',
      after: { reportNumber: '#2001' },
    }),
    expect.objectContaining({ entityId: 'conversation-1' }),
  ]);
  expect(typeof kit.audit.rows[1]?.metadata?.cursor).toBe('string');
});

it('still reads through a closed report', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'conversation', 'conversation-1');
  await kit.reports.updateStatus(
    report.id,
    'open',
    'dismissed',
    kit.clock.now(),
  );
  expect(
    (
      await useCase.execute('admin-1', '203.0.113.7', report.id, {
        cursor: null,
        limit: 20,
      })
    ).page.items,
  ).toHaveLength(1);
});

it('answers NOT_FOUND for a listing report or an unknown report, without an audit row', async () => {
  const { kit, useCase } = setup();
  const report = await kit.report('buyer-1', 'listing', 'listing-1');
  for (const id of [report.id, 'none'])
    expect(
      await codeOf(
        useCase.execute('admin-1', '203.0.113.7', id, {
          cursor: null,
          limit: 20,
        }),
      ),
    ).toEqual([ErrorCode.NOT_FOUND, undefined]);
  expect(kit.audit.rows).toEqual([]);
});
