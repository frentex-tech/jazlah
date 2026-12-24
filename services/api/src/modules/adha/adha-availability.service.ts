import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { ReadAdhaProductsUseCase, type NamedReference } from '@modules/catalog';
import { SchedulingService, type CheckoutDay } from '@modules/scheduling';
import { VendorDirectory } from '@modules/vendors';
import { adhaPhaseOf } from './adha-phase-of';
import { AdhaSeasonService } from './adha-season.service';
import type { PublicAdhaVendorDaysResponseDto } from './dto/public-adha-vendor-days-response.dto';
import { toAdhaVendorDaysResponse } from './to-adha-vendor-days-response';

/**
 * One vendor's season days for the product page (ADH-API-1 #131, contract §3.2), not
 * cached. Each slot's remaining and each day's cut-off are scheduling's, exactly as
 * checkout decides them (`SchedulingService.availableDays` for an Adha booking, once per
 * method the days need), so the picker and checkout never disagree. NOT_FOUND with no
 * active season, a vendor not active, or a `productId` not among its visible Adha products
 * (none is visible while the phase is closed: the days then answer no cuts). A vendor
 * with no visible Adha product at all answers no day (`days: []`).
 */
@Injectable()
export class AdhaAvailabilityService {
  constructor(
    private readonly seasons: AdhaSeasonService,
    private readonly vendors: VendorDirectory,
    private readonly products: ReadAdhaProductsUseCase,
    private readonly scheduling: SchedulingService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async days(
    vendorId: string,
    productId?: string,
  ): Promise<PublicAdhaVendorDaysResponseDto> {
    const season = await this.seasons.readRow();
    if (season === null || !season.isActive)
      throw new AppError(ErrorCode.NOT_FOUND);
    const [active, products] = await Promise.all([
      this.vendors.isActive(vendorId),
      this.products.execute({ vendorId }),
    ]);
    if (!active) throw new AppError(ErrorCode.NOT_FOUND);
    const now = this.clock.now();
    // Adha products are visible only while the phase is open (contract §1, §2.3).
    const open = adhaPhaseOf(season, now) !== 'closed';
    const offered = products.filter(
      (product) =>
        open &&
        product.isVisible &&
        (productId === undefined || product.id === productId),
    );
    if (productId !== undefined && offered.length === 0)
      throw new AppError(ErrorCode.NOT_FOUND);
    // A vendor with no visible Adha product offers no day at all (QA ADH-F6).
    if (!products.some((product) => product.isVisible))
      return {
        ...toAdhaVendorDaysResponse({
          season,
          now,
          vendorId,
          scheduled: new Map(),
          cuts: [],
        }),
        days: [],
      };
    const cuts = new Map<string, NamedReference>();
    for (const cut of offered.flatMap((product) => product.cuts))
      if (!cuts.has(cut.id)) cuts.set(cut.id, cut);
    // A `both` day is scheduled for delivery too, so one call covers most seasons.
    const methods = new Set(
      season.days.map((day) =>
        day.methods === 'both' ? 'delivery' : day.methods,
      ),
    );
    const scheduled = new Map<string, CheckoutDay>();
    for (const days of await Promise.all(
      [...methods].map((method) =>
        this.scheduling.availableDays({
          vendorId,
          method,
          orderTypes: ['adha'],
        }),
      ),
    ))
      for (const day of days)
        if (!scheduled.has(day.date)) scheduled.set(day.date, day);
    return toAdhaVendorDaysResponse({
      season,
      now,
      vendorId,
      scheduled,
      cuts: [...cuts.values()],
    });
  }
}
