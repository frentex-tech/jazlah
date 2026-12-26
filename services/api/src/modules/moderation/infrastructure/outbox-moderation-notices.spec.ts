import type { FeedPost } from '../domain/feed-post.type';
import { OutboxModerationNotices } from './outbox-moderation-notices';

function setup() {
  const facts: {
    key: string;
    topic: string;
    payload: Readonly<Record<string, string>>;
  }[] = [];
  const notices = new OutboxModerationNotices({
    write: (key, topic, payload) => {
      facts.push({ key, topic, payload });
      return Promise.resolve();
    },
  });
  return { facts, notices };
}

const TOPIC = 'notifications.transactional';
const post = (type: FeedPost['type']): FeedPost => ({
  type,
  id: 'post-1',
  ownerId: 'owner-1',
  title: 'مطلوب 10 كيس شعير',
  titleEn: 'Wanted 10 bags barley',
  status: 'removed',
});

it('writes the seller decisions to the applicant, opening the application', async () => {
  const { facts, notices } = setup();
  const n = { actionId: 'step-1', userId: 'u1', applicationId: 'app-1' };
  await notices.sellerApproved(n);
  await notices.sellerRejected({ ...n, actionId: 'step-2' });
  expect(facts).toEqual([
    {
      key: 'feed-moderation:step-1',
      topic: TOPIC,
      payload: {
        userId: 'u1',
        kind: 'feed_seller_approved',
        feedSellerApplicationId: 'app-1',
      },
    },
    {
      key: 'feed-moderation:step-2',
      topic: TOPIC,
      payload: {
        userId: 'u1',
        kind: 'feed_seller_rejected',
        feedSellerApplicationId: 'app-1',
      },
    },
  ]);
});

it('writes a post removal and restore to its owner with both titles, on the post route', async () => {
  const { facts, notices } = setup();
  await notices.postRemoved({ actionId: 'step-1', post: post('feed_listing') });
  await notices.postRestored({
    actionId: 'step-2',
    post: post('feed_buy_request'),
  });
  expect(facts).toEqual([
    {
      key: 'feed-moderation:step-1',
      topic: TOPIC,
      payload: {
        userId: 'owner-1',
        kind: 'feed_listing_removed',
        feedListingId: 'post-1',
        titleAr: 'مطلوب 10 كيس شعير',
        titleEn: 'Wanted 10 bags barley',
      },
    },
    {
      key: 'feed-moderation:step-2',
      topic: TOPIC,
      payload: {
        userId: 'owner-1',
        kind: 'feed_listing_restored',
        feedBuyRequestId: 'post-1',
        titleAr: 'مطلوب 10 كيس شعير',
        titleEn: 'Wanted 10 bags barley',
      },
    },
  ]);
});

it('opens the feed home of the recipient for a warning, a ban (with its reason) and an unban', async () => {
  const { facts, notices } = setup();
  await notices.warned({ actionId: 'step-1', userId: 'u2' });
  await notices.banned({ actionId: 'step-2', userId: 'u2', reason: 'احتيال' });
  await notices.unbanned({ actionId: 'step-3', userId: 'u2' });
  expect(facts.map((f) => [f.key, f.payload])).toEqual([
    [
      'feed-moderation:step-1',
      { userId: 'u2', kind: 'feed_warning', feedUserId: 'u2' },
    ],
    [
      'feed-moderation:step-2',
      { userId: 'u2', kind: 'feed_banned', feedUserId: 'u2', reason: 'احتيال' },
    ],
    [
      'feed-moderation:step-3',
      { userId: 'u2', kind: 'feed_unbanned', feedUserId: 'u2' },
    ],
  ]);
});
