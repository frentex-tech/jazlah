import type { VendorRating } from '../domain/vendor-rating.type';
import type { VendorWithImages } from '../application/vendor-with-images.type';
import type { PublicVendorResponseDto } from './dto/public-vendor-response.dto';

/** A vendor as anyone sees it; the contact details and VAT number stay out. The ratings only when given (public routes). */
export function toPublicVendorResponse({
  vendor,
  logoUrl,
  coverUrl,
  rating,
}: VendorWithImages & {
  rating?: VendorRating | null;
}): PublicVendorResponseDto {
  return {
    id: vendor.id,
    name: { ...vendor.name },
    description: { ...vendor.description },
    logoUrl,
    coverUrl,
    city: vendor.city,
    ...(rating === undefined
      ? {}
      : { ratingAvg: rating?.avg ?? null, ratingCount: rating?.count ?? null }),
  };
}
