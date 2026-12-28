import type { VisitVendorProfile } from '../domain/visit-vendor-profile.type';
import type { VisitVendorResponseDto } from './dto/visit-vendor-response.dto';
import { toVisitFarmResponse } from './to-visit-farm-response';

/** A vendor of the public list (§3.3); offered vendors have a farm, so none is skipped in practice. */
export function toVisitVendorResponse(
  profile: VisitVendorProfile,
): VisitVendorResponseDto[] {
  const { config } = profile;
  if (config.farm === null) return [];
  return [
    {
      id: config.vendorId,
      name: { ...profile.name },
      logoUrl: profile.logoUrl,
      coverImageUrl: profile.coverImageUrl,
      ratingAverage: profile.ratingAverage,
      ratingCount: profile.ratingCount,
      city: profile.city,
      isPlatform: profile.isPlatform,
      visitFeeHalalas: config.visitFeeHalalas,
      feeCreditAvailable: config.feeCreditAvailable,
      farm: toVisitFarmResponse(config.farm, false),
    },
  ];
}
