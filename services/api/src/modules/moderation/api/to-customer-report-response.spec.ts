import { REPORT_2041 } from './admin-post-fixtures.fake';
import { toCustomerReportResponse } from './to-customer-report-response';

describe('toCustomerReportResponse', () => {
  it('writes the contract §5.1 reporter view only', () => {
    expect(
      toCustomerReportResponse({
        ...REPORT_2041,
        targetType: 'conversation',
        targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
        status: 'open',
        closedAt: null,
      }),
    ).toEqual({
      id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      number: 2041,
      targetType: 'conversation',
      targetId: '5f1c2d3e-4a5b-4c6d-8e7f-9a0b1c2d3e4f',
      reason: 'fraud',
      status: 'open',
      createdAt: '2026-12-27T06:18:00.000Z',
    });
  });
});
