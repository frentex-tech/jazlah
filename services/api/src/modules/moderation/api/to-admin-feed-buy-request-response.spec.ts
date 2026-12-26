import { OPEN_BUY_REQUEST } from './admin-post-fixtures.fake';
import { toAdminFeedBuyRequestResponse } from './to-admin-feed-buy-request-response';

describe('toAdminFeedBuyRequestResponse', () => {
  it('writes the contract §5.3 buy request item, with `owner` and no removedBy', () => {
    expect(
      toAdminFeedBuyRequestResponse({ post: OPEN_BUY_REQUEST, openReports: 0 }),
    ).toEqual({
      id: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
      type: {
        id: '0b8f6a3e-2c1d-4e5f-9a7b-1c2d3e4f5a61',
        code: 'alfalfa',
        name: { ar: 'برسيم', en: 'Alfalfa' },
      },
      quantity: 5,
      unit: 'ton',
      unitWeightKg: null,
      budgetHalalasPerUnit: 185000,
      city: 'الرياض',
      neededBy: null,
      notes: 'برسيم حجازي نظيف، الاستلام من المزرعة',
      status: 'open',
      expiresAt: '2027-01-08T07:00:00.000Z',
      responsesCount: 3,
      owner: {
        id: '4d5e6f70-8192-4a3b-b4c5-d6e7f8091a2b',
        name: 'منصور الحربي',
        phone: '+966500000002',
        feedBanned: false,
      },
      openReports: 0,
      removedAt: null,
      removedReasonCode: null,
      removedNote: null,
      createdAt: '2026-12-25T07:00:00.000Z',
    });
  });
});
