import { CONVERSATION_REPORT_2041 } from './report-2041-fixture.fake';
import { toAdminFeedReportDetailResponse } from './to-admin-feed-report-detail-response';

describe('toAdminFeedReportDetailResponse', () => {
  it('writes the contract §5.4 detail', () => {
    expect(
      toAdminFeedReportDetailResponse({
        report: CONVERSATION_REPORT_2041,
        contextStatus: 'active',
        previousReports: 2,
        actions: [
          {
            id: 'step-1',
            kind: 'report_warned',
            reportId: CONVERSATION_REPORT_2041.id,
            subjectType: 'feed_report',
            subjectId: CONVERSATION_REPORT_2041.id,
            causedById: null,
            note: null,
            actor: {
              id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
              name: 'عبدالرحمن',
            },
            createdAt: new Date('2026-11-11T07:00:00.000Z'),
          },
        ],
        allowedActions: ['remove_content', 'ban', 'close'],
      }),
    ).toEqual({
      id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      number: 2041,
      status: 'in_review',
      targetType: 'conversation',
      targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
      reason: 'fraud',
      note: null,
      reporter: {
        id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
        name: 'سلطان القحطاني',
      },
      reportedUser: {
        id: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
        name: 'مؤسسة السهل للأعلاف',
        feedBanned: false,
      },
      context: {
        type: 'feed_listing',
        id: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b',
        title: 'علف ماشية حلّاب',
        status: 'active',
      },
      previousReports: 2,
      actions: [
        {
          action: 'warn',
          note: null,
          at: '2026-11-11T07:00:00.000Z',
          by: {
            id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
            name: 'عبدالرحمن',
          },
        },
      ],
      allowedActions: ['remove_content', 'ban', 'close'],
      createdAt: '2026-11-11T06:18:00.000Z',
      closedAt: null,
    });
  });
});
