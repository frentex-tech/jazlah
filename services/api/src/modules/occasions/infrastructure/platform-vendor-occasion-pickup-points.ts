import { Injectable } from '@nestjs/common';
import { SchedulingService } from '@modules/scheduling';
import { PlatformVendorIdentity } from '@modules/vendors';
import type { OccasionPickupPoint } from '../domain/occasion-pickup-point.type';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';

/** `OccasionPickupPoints`: the platform vendor's pickup point (`SchedulingService.pickupTerms`). */
@Injectable()
export class PlatformVendorOccasionPickupPoints implements OccasionPickupPoints {
  constructor(
    private readonly platform: PlatformVendorIdentity,
    private readonly scheduling: SchedulingService,
  ) {}

  async pickupPoint(): Promise<OccasionPickupPoint | null> {
    const vendorId = await this.platform.platformVendorId();
    if (vendorId === null) return null;
    const { point } = await this.scheduling.pickupTerms(vendorId);
    return {
      name: point.name,
      address: point.address,
      latitude: point.location?.latitude ?? null,
      longitude: point.location?.longitude ?? null,
    };
  }
}
