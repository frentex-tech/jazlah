import type { VendorRatings } from '../domain/ports/vendor-ratings.port';
import type { PublicVendorView } from './public-vendor-view.type';
import type { VendorWithImages } from './vendor-with-images.type';

/** The vendors with their ratings, in one read; null ratings while the flag is off. */
export async function withRatings(
  ratings: VendorRatings,
  found: readonly VendorWithImages[],
): Promise<PublicVendorView[]> {
  const shown = await ratings.shownOf(found.map((item) => item.vendor.id));
  return found.map((item) => ({
    ...item,
    rating:
      shown === null
        ? null
        : (shown.get(item.vendor.id) ?? { avg: null, count: 0 }),
  }));
}
