import { Injectable } from '@nestjs/common';
import type { CookSchedule, CookingDay } from '@modules/catalog';
import { SchedulingService } from '@modules/scheduling';
import { OperationsSettingsService } from '@modules/settings';
import { VendorDirectory } from '@modules/vendors';

const NO_DAY = { earliestDate: null, windowStart: null } as const;

/**
 * When cooked food ordered now can arrive, for the catalog's COOK_SCHEDULE (KIT-API-1,
 * contract §5.5): the first open delivery day of JAZLA's store for a `cooked` cart, and
 * the `cutoffs.cooked` same-day time. No platform store or no open day: no date.
 */
@Injectable()
export class KitchenCookScheduleService implements CookSchedule {
  constructor(
    private readonly scheduling: SchedulingService,
    private readonly settings: OperationsSettingsService,
    private readonly vendors: VendorDirectory,
  ) {}

  async cookingDay(): Promise<CookingDay> {
    const [vendorId, settings] = await Promise.all([
      this.vendors.platformVendorId(),
      this.settings.current(),
    ]);
    const sameDayCutoff = settings.cutoffs.cooked.time;
    if (vendorId === null) {
      return { ...NO_DAY, sameDayCutoff };
    }
    const days = await this.scheduling.availableDays({
      vendorId,
      method: 'delivery',
      orderTypes: ['cooked'],
    });
    const day = days.find((candidate) => candidate.isAvailable);
    return day?.window
      ? { earliestDate: day.date, windowStart: day.window.start, sameDayCutoff }
      : { ...NO_DAY, sameDayCutoff };
  }
}
