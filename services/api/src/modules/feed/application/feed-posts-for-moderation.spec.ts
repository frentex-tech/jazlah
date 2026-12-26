import { FixedClock } from '@common/time/fixed-clock.fake';
import {
  feedBuyRequestFixture,
  InMemoryFeedBuyRequests,
} from '../domain/fakes/in-memory-feed-buy-requests.fake';
import {
  feedListingFixture,
  InMemoryFeedListings,
} from '../domain/fakes/in-memory-feed-listings.fake';
import { InMemoryFeedPostRemovals } from '../domain/fakes/in-memory-feed-post-removals.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import type { FeedListing } from '../domain/feed-listing.type';
import { FeedPostsForModeration } from './feed-posts-for-moderation';

const NOW = new Date('2026-12-26T09:00:00.000Z');
const LISTING = feedListingFixture();
const REQUEST = feedBuyRequestFixture();
const L = { type: 'feed_listing', id: LISTING.id } as const;
const R = { type: 'feed_buy_request', id: REQUEST.id } as const;
const REMOVAL = {
  reasonCode: 'misleading',
  note: 'السعر لا يطابق الوصف',
  actorId: 'admin-1',
  at: NOW,
} as const;

function setUp(
  listing: Partial<FeedListing> = {},
  request: Partial<FeedBuyRequest> = {},
) {
  const listings = new InMemoryFeedListings([{ ...LISTING, ...listing }]);
  const requests = new InMemoryFeedBuyRequests([{ ...REQUEST, ...request }]);
  const removals = new InMemoryFeedPostRemovals(listings, requests);
  return {
    listings,
    requests,
    removals,
    posts: new FeedPostsForModeration(
      listings,
      requests,
      removals,
      new FixedClock(NOW),
    ),
  };
}

describe('FeedPostsForModeration', () => {
  it('finds a listing with its title twice and the stored status, deleted included', async () => {
    const { posts } = setUp({ status: 'deleted' });

    await expect(posts.find(L)).resolves.toEqual({
      type: 'feed_listing',
      id: LISTING.id,
      ownerId: LISTING.sellerId,
      title: LISTING.title,
      titleEn: LISTING.title,
      status: 'deleted',
    });
  });

  it('finds a buy request with its card titles', async () => {
    await expect(setUp().posts.find(R)).resolves.toEqual({
      type: 'feed_buy_request',
      id: REQUEST.id,
      ownerId: REQUEST.requesterId,
      title: 'مطلوب 5 طن برسيم',
      titleEn: 'Wanted: 5 tons of alfalfa',
      status: 'open',
    });
  });

  it('answers null for an unknown post', async () => {
    const { posts } = setUp();

    await expect(posts.find({ ...L, id: 'nope' })).resolves.toBeNull();
    await expect(posts.lockForWrite({ ...R, id: 'nope' })).resolves.toBeNull();
  });

  it('locks through the repositories', async () => {
    const { posts, listings, requests } = setUp();

    await posts.lockForWrite(L);
    await posts.lockForWrite(R);

    expect(listings.locks).toContain(`listing:${LISTING.id}`);
    expect(requests.locks).toContain(REQUEST.id);
  });

  describe('isVisibleTo, as the signed-in detail', () => {
    const OWNER = LISTING.sellerId;
    const PAST = new Date(NOW.getTime() - 1);

    it.each<[string, Partial<FeedListing>, string, boolean]>([
      ['active, to others', {}, 'other', true],
      [
        'active at the expiry instant, to others',
        { expiresAt: NOW },
        'other',
        false,
      ],
      ['paused, to others', { status: 'paused' }, 'other', false],
      ['removed, to others', { status: 'removed' }, 'other', false],
      [
        'a disabled seller, to others',
        { seller: { ...LISTING.seller, active: false } },
        'other',
        false,
      ],
      ['paused, to the owner', { status: 'paused' }, OWNER, true],
      ['expired on read, to the owner', { expiresAt: PAST }, OWNER, true],
      ['removed, to the owner', { status: 'removed' }, OWNER, true],
      ['deleted, to the owner', { status: 'deleted' }, OWNER, false],
    ])('a listing %s', async (_label, listing, viewer, visible) => {
      await expect(setUp(listing).posts.isVisibleTo(L, viewer)).resolves.toBe(
        visible,
      );
    });

    it.each<[string, Partial<FeedBuyRequest>, string, boolean]>([
      ['open, to others', {}, 'other', true],
      ['past expiresAt, to others', { expiresAt: NOW }, 'other', false],
      ['closed, to others', { status: 'closed' }, 'other', false],
      [
        'of a disabled requester, to others',
        { requesterActive: false },
        'other',
        false,
      ],
      [
        'removed, to the owner',
        { status: 'removed' },
        REQUEST.requesterId,
        true,
      ],
      ['closed, to the owner', { status: 'closed' }, REQUEST.requesterId, true],
    ])('a buy request %s', async (_label, request, viewer, visible) => {
      await expect(
        setUp({}, request).posts.isVisibleTo(R, viewer),
      ).resolves.toBe(visible);
    });

    it('is false for an unknown post', async () => {
      await expect(
        setUp().posts.isVisibleTo({ ...L, id: 'nope' }, OWNER),
      ).resolves.toBe(false);
    });
  });

  it('removes a post and answers it as stored', async () => {
    const { posts, removals } = setUp();

    await expect(posts.remove(L, REMOVAL)).resolves.toMatchObject({
      status: 'removed',
    });
    await expect(posts.remove(R, REMOVAL)).resolves.toMatchObject({
      status: 'removed',
    });
    expect(removals.removedBy.get(LISTING.id)).toBe('admin-1');
  });

  describe('restore', () => {
    const AHEAD = new Date(NOW.getTime() + 1);

    it.each<[string, Partial<FeedListing>, string]>([
      ['a live listing to active', { expiresAt: AHEAD }, 'active'],
      [
        'a listing at its expiry instant to expired',
        { expiresAt: NOW },
        'expired',
      ],
    ])('brings %s', async (_label, listing, status) => {
      const { posts, listings } = setUp({
        ...listing,
        status: 'removed',
        removedReasonCode: 'fraud',
        removedNote: 'x',
      });

      await expect(posts.restore(L, NOW)).resolves.toMatchObject({ status });
      expect(listings.rows.get(LISTING.id)).toMatchObject({
        removedReasonCode: null,
        removedNote: null,
      });
    });

    it.each<[string, Date, string]>([
      ['a live request to open', AHEAD, 'open'],
      ['a request at its expiry instant to expired', NOW, 'expired'],
    ])('brings %s', async (_label, expiresAt, status) => {
      const { posts } = setUp({}, { status: 'removed', expiresAt });

      await expect(posts.restore(R, NOW)).resolves.toMatchObject({ status });
    });
  });
});
