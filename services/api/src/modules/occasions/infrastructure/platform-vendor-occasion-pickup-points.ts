import { Injectable } from '@nestjs/common';
import { SchedulingService } from '@modules/scheduling';
import { PlatformVendorIdentity, VendorDirectory } from '@modules/vendors';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';

/**
 * `OccasionPickupPoints`: the platform vendor's pickup point (`SchedulingService.pickupTerms`),
 * with the store's city (`VendorDirectory.storeOf`, the same text in both languages).
 */
@Injectable()
export class PlatformVendorOccasionPickupPoints implements OccasionPickupPoints {
  constructor(
    private readonly platform: PlatformVendorIdentity,
    private readonly scheduling: SchedulingService,
    private readonly vendors: VendorDirectory,
  ) {}

  async pickupPoint(): Promise<OccasionPickupPoint | null> {
    const vendorId = await this.platform.platformVendorId();
    if (vendorId === null) return null;
    const [{ point }, store] = await Promise.all([
      this.scheduling.pickupTerms(vendorId),
      this.vendors.storeOf(vendorId),
    ]);
    const city = store?.city ?? null;
    return {
      name: point.name,
      city: city === null ? null : { ar: city, en: city },
      address: point.address,
      latitude: point.location?.latitude ?? null,
      longitude: point.location?.longitude ?? null,
    };
  }
}
