import { OutboxFeedNotices } from './outbox-feed-notices';

function setup(feed = true) {
  const facts: {
    key: string;
    topic: string;
    payload: Readonly<Record<string, string>>;
  }[] = [];
  const notices = new OutboxFeedNotices(
    {
      write: (key, topic, payload) => {
        facts.push({ key, topic, payload });
        return Promise.resolve();
      },
    },
    { isEnabled: (flag) => Promise.resolve(flag === 'feed' && feed) },
  );
  return { facts, notices };
}

const listing = {
  listingId: 'listing-1',
  sellerId: 'seller-1',
  title: 'برسيم حجازي',
  expiresAt: new Date('2027-01-24T09:00:00.000Z'),
};
const request = {
  requestId: 'request-1',
  requesterId: 'buyer-1',
  conversationId: 'conversation-1',
  titleAr: 'مطلوب 5 طن برسيم',
  titleEn: 'Wanted: 5 ton Alfalfa',
};

it('keys the listing notices by expiresAt, so a renewed listing warns and expires again', async () => {
  const { facts, notices } = setup();
  await notices.listingExpiring(listing);
  await notices.listingExpired(listing);
  const renewed = {
    ...listing,
    expiresAt: new Date('2027-02-23T09:00:00.000Z'),
  };
  await notices.listingExpiring(renewed);
  expect(facts).toEqual([
    {
      key: 'feed-listing-expiring:listing-1:2027-01-24T09:00:00.000Z',
      topic: 'notifications.transactional',
      payload: {
        userId: 'seller-1',
        feedListingId: 'listing-1',
        kind: 'feed_listing_expiring',
        title: 'برسيم حجازي',
        expiresAt: '2027-01-24T09:00:00.000Z',
      },
    },
    {
      key: 'feed-listing-expired:listing-1:2027-01-24T09:00:00.000Z',
      topic: 'notifications.transactional',
      payload: {
        userId: 'seller-1',
        feedListingId: 'listing-1',
        kind: 'feed_listing_expired',
        title: 'برسيم حجازي',
      },
    },
    expect.objectContaining({
      key: 'feed-listing-expiring:listing-1:2027-02-23T09:00:00.000Z',
    }),
  ]);
});

it('keys a respond by request and seller, to the requester', async () => {
  const { facts, notices } = setup();
  await notices.buyRequestResponded(request, 'seller-7');
  expect(facts).toEqual([
    {
      key: 'feed-buy-request-responded:request-1:seller-7',
      topic: 'notifications.transactional',
      payload: {
        userId: 'buyer-1',
        feedBuyRequestId: 'request-1',
        conversationId: 'conversation-1',
        kind: 'feed_buy_request_responded',
        titleAr: 'مطلوب 5 طن برسيم',
        titleEn: 'Wanted: 5 ton Alfalfa',
      },
    },
  ]);
});

it('writes nothing while the feed flag is off', async () => {
  const { facts, notices } = setup(false);
  await notices.listingExpiring(listing);
  await notices.listingExpired(listing);
  await notices.buyRequestResponded(request, 'seller-7');
  expect(facts).toEqual([]);
});
