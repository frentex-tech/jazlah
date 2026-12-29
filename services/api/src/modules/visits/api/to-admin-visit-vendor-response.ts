import type { VisitVendorProfile } from '../domain/visit-vendor-profile.type';
import type { AdminVisitVendorResponseDto } from './dto/admin-visit-vendor-response.dto';
import { toVendorVisitSettingsResponse } from './to-vendor-visit-settings-response';

export function toAdminVisitVendorResponse(
  profile: VisitVendorProfile,
): AdminVisitVendorResponseDto {
  const { vendorId, ...settings } = toVendorVisitSettingsResponse(
    profile.config,
  );
  return {
    vendorId,
    name: { ...profile.name },
    isPlatform: profile.isPlatform,
    status: profile.config.active ? 'active' : 'suspended',
    ...settings,
  };
}
