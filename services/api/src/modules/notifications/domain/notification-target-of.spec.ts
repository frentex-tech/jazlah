import { AppError } from '@common/errors/app-error';
import { notificationTargetOf } from './notification-target-of';
const NONE = {
  orderId: null,
  charitySacrificeId: null,
  campaignId: null,
  occasionRequestId: null,
  feedListingId: null,
  feedBuyRequestId: null,
};
describe('notificationTargetOf', () => {
  it('opens the order when the notification is about one', () => {
    expect(notificationTargetOf({ ...NONE, orderId: 'order-1' })).toEqual({
      route: 'order',
      id: 'order-1',
    });
  });
  it('opens the batch when the notification is about a charity sacrifice', () => {
    expect(
      notificationTargetOf({ ...NONE, charitySacrificeId: 'sacrifice-1' }),
    ).toEqual({ route: 'charity', id: 'sacrifice-1' });
  });
  it('opens the occasion request when the notification is about one', () => {
    expect(
      notificationTargetOf({ ...NONE, occasionRequestId: 'occasion-1' }),
    ).toEqual({ route: 'occasion', id: 'occasion-1' });
  });
  it('opens the seller’s feed listing or the customer’s buy request (feed.md §7)', () => {
    expect(
      notificationTargetOf({ ...NONE, feedListingId: 'listing-1' }),
    ).toEqual({ route: 'feed_listing', id: 'listing-1' });
    expect(
      notificationTargetOf({ ...NONE, feedBuyRequestId: 'request-1' }),
    ).toEqual({ route: 'feed_buy_request', id: 'request-1' });
  });
  it('opens a campaign, with its deep link when it has one', () => {
    expect(notificationTargetOf({ ...NONE, campaignId: 'campaign-1' })).toEqual(
      { route: 'campaign', id: 'campaign-1' },
    );
    expect(
      notificationTargetOf(
        { ...NONE, campaignId: 'campaign-1' },
        { kind: 'category', id: 'category-1' },
      ),
    ).toEqual({
      route: 'campaign',
      id: 'campaign-1',
      link: { kind: 'category', id: 'category-1' },
    });
  });
  it('never answers without an id', () => {
    expect(() => notificationTargetOf(NONE)).toThrow(AppError);
  });
});
