export const STORY_LINKS = Symbol('STORY_LINKS');

/** What a story may link to (the catalog module). */
export interface StoryLinks {
  /** The store of a published product anyone may see; null otherwise. */
  publishedProductVendorOf(productId: string): Promise<string | null>;
}
