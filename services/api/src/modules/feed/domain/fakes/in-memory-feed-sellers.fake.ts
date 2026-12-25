import type { FeedSellers } from '../ports/feed-sellers.port';

/** FeedSellers in memory (unit tests only): the approved sellers are `sellers`. */
export class InMemoryFeedSellers implements FeedSellers {
  constructor(readonly sellers = new Set<string>()) {}

  isSeller(userId: string): Promise<boolean> {
    return Promise.resolve(this.sellers.has(userId));
  }

  sellersAmong(userIds: readonly string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(userIds.filter((id) => this.sellers.has(id))),
    );
  }
}
