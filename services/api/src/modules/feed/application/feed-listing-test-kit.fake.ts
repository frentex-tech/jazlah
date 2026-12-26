import { AppError } from '@common/errors/app-error';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryFeedListingImages } from '../domain/fakes/in-memory-feed-listing-images.fake';
import { InMemoryFeedListings } from '../domain/fakes/in-memory-feed-listings.fake';
import { InMemoryFeedNotices } from '../domain/fakes/in-memory-feed-notices.fake';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import { InMemoryFeedSettings } from '../domain/fakes/in-memory-feed-settings.fake';
import type { FeedListing } from '../domain/feed-listing.type';
import { FeedEligibility } from './feed-eligibility';
import { FeedListingViewCounter } from './feed-listing-view-counter';
import { FeedListingViews } from './feed-listing-views';

export const SELLER = 'seller-1';
export const OTHER = 'seller-2';
export const NOW = new Date('2026-12-26T09:00:00.000Z');
export const IMAGE = '00000000-0000-4000-8000-0000000c0001';
export const IMAGE_2 = '00000000-0000-4000-8000-0000000c0002';

/** The listings part's collaborators in memory, for the use case tests (unit tests only). */
export function feedListingTestKit(listings: readonly FeedListing[] = []) {
  const clock = new FixedClock(NOW);
  const listingsRepo = new InMemoryFeedListings(listings);
  const images = new InMemoryFeedListingImages([
    {
      id: IMAGE,
      ownerId: SELLER,
      purpose: 'feed.listing-image',
      isReady: true,
    },
    {
      id: IMAGE_2,
      ownerId: SELLER,
      purpose: 'feed.listing-image',
      isReady: true,
    },
  ]);
  const sellers = new InMemoryFeedSellers(new Set([SELLER, OTHER]));
  const real = new FeedEligibility(sellers);
  /** Who `assertNotBanned` was asked about (K-11). */
  const banChecks: string[] = [];
  const eligibility = {
    assertSeller: (userId: string) => real.assertSeller(userId),
    assertMember: (userId: string) => real.assertMember(userId),
    assertNotBanned: (userId: string) => {
      banChecks.push(userId);
      return Promise.resolve();
    },
  };
  const settings = new InMemoryFeedSettings();
  const counts = new Map<string, number>();
  const views = new FeedListingViews(images, clock, sellers, {
    countByContexts: () => Promise.resolve(counts),
  });
  return {
    clock,
    listings: listingsRepo,
    locks: () => listingsRepo.locks,
    images,
    sellers,
    eligibility,
    banChecks,
    settings,
    counts,
    views,
    counter: new FeedListingViewCounter(listingsRepo),
    notices: new InMemoryFeedNotices(),
    transactions: { run: <T>(work: () => Promise<T>) => work() },
    phones: {
      phoneOf: (userId: string) =>
        Promise.resolve(userId === SELLER ? '+966501234567' : null),
    },
  };
}

/** The code and details of the AppError `work` rejects with; the error itself otherwise; null when it resolves. */
export async function feedErrorOf(work: Promise<unknown>): Promise<unknown> {
  try {
    await work;
  } catch (error) {
    return error instanceof AppError ? [error.code, error.details] : error;
  }
  return null;
}
