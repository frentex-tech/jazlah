import { isVisitsOffered } from '../domain/is-visits-offered';
import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { VendorVisitSettingsResponseDto } from './dto/vendor-visit-settings-response.dto';
import { toVisitFarmResponse } from './to-visit-farm-response';

export function toVendorVisitSettingsResponse(
  config: VendorVisitConfig,
): VendorVisitSettingsResponseDto {
  return {
    vendorId: config.vendorId,
    visitsEnabled: config.visitsEnabled,
    visitFeeHalalas: config.visitFeeHalalas,
    feeCreditAvailable: config.feeCreditAvailable,
    farm: config.farm === null ? null : toVisitFarmResponse(config.farm, true),
    offered: isVisitsOffered(config),
  };
}
