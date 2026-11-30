import type { StoryVendors } from '../ports/story-vendors.port';
import type { StoryVendorCard } from '../story-vendor-card.type';

/** StoryVendors in memory (unit tests only): `cards` by vendor id. */
export class InMemoryStoryVendors implements StoryVendors {
  cards = new Map<string, StoryVendorCard>();

  cardsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, StoryVendorCard>> {
    return Promise.resolve(
      new Map([...this.cards].filter(([id]) => ids.includes(id))),
    );
  }
}
