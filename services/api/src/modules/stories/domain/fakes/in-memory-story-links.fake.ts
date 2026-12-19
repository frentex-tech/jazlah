import type { StoryLinks } from '../ports/story-links.port';

/** StoryLinks on a map of published products to their stores (unit tests only). */
export class InMemoryStoryLinks implements StoryLinks {
  products = new Map<string, string>();

  publishedProductVendorOf(productId: string): Promise<string | null> {
    return Promise.resolve(this.products.get(productId) ?? null);
  }
}
