import { REMOVED_LISTING, REPORT_2041 } from './admin-post-fixtures.fake';
import { toAdminFeedListingDetailResponse } from './to-admin-feed-listing-detail-response';
import { toAdminFeedListingResponse } from './to-admin-feed-listing-response';

describe('toAdminFeedListingDetailResponse', () => {
  it('writes the contract §5.3 detail after a removal: the item plus seller phone, removedBy, reports, allowedActions', () => {
    const view = {
      post: REMOVED_LISTING,
      openReports: 0,
      reports: [REPORT_2041],
      allowedActions: ['restore' as const],
    };
    const item = toAdminFeedListingResponse(view);
    const detail = toAdminFeedListingDetailResponse(view);
    expect(detail).toEqual({
      ...item,
      seller: { ...item.seller, phone: '+966501234567' },
      removedAt: '2026-12-27T07:00:00.000Z',
      removedReasonCode: 'misleading',
      removedNote: 'السعر لا يطابق الوصف',
      removedBy: {
        id: '3c4d5e6f-7081-4923-a4b5-c6d7e8f90a1b',
        name: 'عبدالرحمن',
      },
      reports: [
        {
          id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
          number: 2041,
          targetType: 'listing',
          reason: 'fraud',
          status: 'actioned',
          createdAt: '2026-12-27T06:18:00.000Z',
        },
      ],
      allowedActions: ['restore'],
    });
    expect(detail.status).toBe('removed');
  });
});
