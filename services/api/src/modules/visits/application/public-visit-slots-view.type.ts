import type { VendorVisitConfig } from '../domain/vendor-visit-config.type';
import type { PublicVisitDayView } from './public-visit-day-view.type';

/** A vendor's bookable days (§5.1). */
export type PublicVisitSlotsView = Readonly<{
  vendor: VendorVisitConfig;
  maxVisitorsPerBooking: number;
  days: readonly PublicVisitDayView[];
}>;
