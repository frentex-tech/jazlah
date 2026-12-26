import { OPEN_BUY_REQUEST } from './admin-post-fixtures.fake';
import { toAdminFeedBuyRequestDetailResponse } from './to-admin-feed-buy-request-detail-response';
import { toAdminFeedBuyRequestResponse } from './to-admin-feed-buy-request-response';

describe('toAdminFeedBuyRequestDetailResponse', () => {
  it('writes the contract §5.3 detail: the item plus removedBy, reports and allowedActions', () => {
    const view = {
      post: OPEN_BUY_REQUEST,
      openReports: 0,
      reports: [],
      allowedActions: ['remove' as const],
    };
    expect(toAdminFeedBuyRequestDetailResponse(view)).toEqual({
      ...toAdminFeedBuyRequestResponse(view),
      removedBy: null,
      reports: [],
      allowedActions: ['remove'],
    });
  });
});
