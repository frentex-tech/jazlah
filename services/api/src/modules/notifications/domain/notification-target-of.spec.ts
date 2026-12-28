import { AppError } from '@common/errors/app-error';
import { notificationTargetOf } from './notification-target-of';
const NONE = {
  orderId: null,
  charitySacrificeId: null,
  campaignId: null,
  occasionRequestId: null,
  feedListingId: null,
  feedBuyRequestId: null,
  feedSellerApplicationId: null,
  feedUserId: null,
};
describe('notificationTargetOf', () => {
  it('opens the visit booking when the notification is about one', () => {
    expect(
      notificationTargetOf({ ...NONE, visitBookingId: 'booking-1' }),
    ).toEqual({ route: 'visit', id: 'booking-1' });
  });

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
  it('opens the feed listing or buy request (feed.md §7) and the moderation targets (moderation.md §9)', () => {
    expect(
      notificationTargetOf({ ...NONE, feedListingId: 'listing-1' }),
    ).toEqual({ route: 'feed_listing', id: 'listing-1' });
    expect(
      notificationTargetOf({ ...NONE, feedBuyRequestId: 'request-1' }),
    ).toEqual({ route: 'feed_buy_request', id: 'request-1' });
    expect(
      notificationTargetOf({ ...NONE, feedSellerApplicationId: 'app-1' }),
    ).toEqual({ route: 'feed_seller', id: 'app-1' });
    expect(notificationTargetOf({ ...NONE, feedUserId: 'user-1' })).toEqual({
      route: 'feed',
      id: 'user-1',
    });
    expect(
      notificationTargetOf({ ...NONE, reservedAnimalId: 'animal-1' }),
    ).toEqual({ route: 'animal', id: 'animal-1' });
  });
  it('adds the conversation only to a buy request target, and only when set (#998)', () => {
    expect(
      notificationTargetOf({
        ...NONE,
        feedBuyRequestId: 'request-1',
        conversationId: 'conversation-1',
      }),
    ).toEqual({
      route: 'feed_buy_request',
      id: 'request-1',
      conversationId: 'conversation-1',
    });
    expect(
      notificationTargetOf({
        ...NONE,
        feedBuyRequestId: 'request-1',
        conversationId: null,
      }),
    ).toEqual({ route: 'feed_buy_request', id: 'request-1' });
    expect(
      notificationTargetOf({
        ...NONE,
        orderId: 'order-1',
        conversationId: 'conversation-1',
      }),
    ).toEqual({ route: 'order', id: 'order-1' });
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
