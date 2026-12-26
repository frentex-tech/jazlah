import { REPORT_2041 } from './admin-post-fixtures.fake';
import { toPostReportResponse } from './to-post-report-response';

describe('toPostReportResponse', () => {
  it('writes a §5.3 detail report without target id, note or names', () => {
    expect(toPostReportResponse(REPORT_2041)).toEqual({
      id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      number: 2041,
      targetType: 'listing',
      reason: 'fraud',
      status: 'actioned',
      createdAt: '2026-12-27T06:18:00.000Z',
    });
  });
});
