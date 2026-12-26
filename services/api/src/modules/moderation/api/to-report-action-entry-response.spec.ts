import { toReportActionEntryResponse } from './to-report-action-entry-response';

const step = {
  id: 'step-1',
  reportId: 'report-1',
  subjectType: 'feed_report' as const,
  subjectId: 'report-1',
  causedById: null,
  note: null,
  createdAt: new Date('2026-11-11T07:00:00.000Z'),
};

describe('toReportActionEntryResponse', () => {
  it('names each step by the report action that wrote it', () => {
    const admin = { id: 'admin-1', name: 'عبدالرحمن' };
    expect(
      (
        [
          'post_removed',
          'report_warned',
          'user_banned',
          'report_closed',
          'report_dismissed',
        ] as const
      ).map(
        (kind) =>
          toReportActionEntryResponse({ ...step, kind, actor: admin }).action,
      ),
    ).toEqual(['remove_content', 'warn', 'ban', 'close', 'dismiss']);
    expect(
      toReportActionEntryResponse({
        ...step,
        kind: 'report_warned',
        actor: admin,
      }),
    ).toEqual({
      action: 'warn',
      note: null,
      at: '2026-11-11T07:00:00.000Z',
      by: { id: 'admin-1', name: 'عبدالرحمن' },
    });
  });

  it('writes a cascade with its cause as the note and no staff member', () => {
    expect(
      toReportActionEntryResponse({
        ...step,
        kind: 'closed_by_cascade',
        causedById: 'step-0',
        note: 'ban #2050',
        actor: null,
      }),
    ).toEqual({
      action: 'closed_by_cascade',
      note: 'ban #2050',
      at: '2026-11-11T07:00:00.000Z',
      by: null,
    });
  });
});
