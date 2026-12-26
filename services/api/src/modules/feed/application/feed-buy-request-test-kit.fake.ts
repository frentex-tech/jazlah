import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryFeedBuyRequests } from '../domain/fakes/in-memory-feed-buy-requests.fake';
import { InMemoryFeedNotices } from '../domain/fakes/in-memory-feed-notices.fake';
import { InMemoryFeedSellers } from '../domain/fakes/in-memory-feed-sellers.fake';
import { InMemoryFeedSettings } from '../domain/fakes/in-memory-feed-settings.fake';
import type { FeedBuyRequest } from '../domain/feed-buy-request.type';
import { FeedEligibility } from './feed-eligibility';

export const BUYER = 'buyer-1';
export const SELLER = 'seller-1';
/** 12:00 Riyadh on 2026-12-26. */
export const NOW = new Date('2026-12-26T09:00:00.000Z');

/** The buy-requests part's collaborators in memory, for the use case tests (unit tests only). */
export function feedBuyRequestTestKit(
  requests: readonly FeedBuyRequest[] = [],
) {
  const clock = new FixedClock(NOW);
  const repo = new InMemoryFeedBuyRequests(requests);
  const sellers = new InMemoryFeedSellers(new Set([SELLER]));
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
  const flags = new Map<string, boolean>([['chat', true]]);
  return {
    clock,
    requests: repo,
    sellers,
    eligibility,
    banChecks,
    settings: new InMemoryFeedSettings(),
    names: {
      firstNamesOf: (userIds: readonly string[]) =>
        Promise.resolve(
          new Map<string, string | null>(
            userIds.map((id) => [id, id === BUYER ? 'منصور' : null]),
          ),
        ),
    },
    notices: new InMemoryFeedNotices(),
    flags: {
      values: flags,
      isEnabled: (flag: string) => Promise.resolve(flags.get(flag) === true),
    },
    transactions: { run: <T>(work: () => Promise<T>) => work() },
  };
}
