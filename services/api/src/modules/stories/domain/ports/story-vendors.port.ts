import type { StoryVendorCard } from '../story-vendor-card.type';

/** Injection token of the StoryVendors port. */
export const STORY_VENDORS = Symbol('STORY_VENDORS');

/** The stores stories are about (the vendors module). */
export interface StoryVendors {
  /** Each store's name and logo file by id; unknown ids are left out. */
  cardsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, StoryVendorCard>>;
}
