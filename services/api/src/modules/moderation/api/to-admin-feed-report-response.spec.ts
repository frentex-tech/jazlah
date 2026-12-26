import { CONVERSATION_REPORT_2041 } from './report-2041-fixture.fake';
import { toAdminFeedReportResponse } from './to-admin-feed-report-response';

describe('toAdminFeedReportResponse', () => {
  it('writes the contract §5.4 queue item, with the context title snapshot', () => {
    expect(
      toAdminFeedReportResponse({
        ...CONVERSATION_REPORT_2041,
        status: 'open',
      }),
    ).toEqual({
      id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      number: 2041,
      status: 'open',
      targetType: 'conversation',
      reason: 'fraud',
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
      },
      createdAt: '2026-11-11T06:18:00.000Z',
    });
  });
});
