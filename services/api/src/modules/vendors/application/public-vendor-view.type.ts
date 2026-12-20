import type { VendorRating } from '../domain/vendor-rating.type';
import type { VendorWithImages } from './vendor-with-images.type';

/** A vendor as anyone sees it: with its images and, while `ratings` is on, its ratings. */
export type PublicVendorView = VendorWithImages &
  Readonly<{ rating: VendorRating | null }>;
