import type { VendorVisitConfig } from '../vendor-visit-config.type';
import type { VisitOverride } from '../visit-override.type';
import type { VisitSettings } from '../visit-settings.type';

/**
 * Reads what decides a vendor's visit slots (D3): the admin settings, the vendor's visit
 * config and its overrides. Shared by the slot routes and the booking use cases.
 */
export interface VisitSchedule {
  settings(): Promise<VisitSettings>;
  /** Null for an unknown vendor. */
  vendor(vendorId: string): Promise<VendorVisitConfig | null>;
  /** The vendor's weekday overrides plus its date overrides from `from` to `to` (Riyadh days), inclusive. */
  overrides(
    vendorId: string,
    from: string,
    to: string,
  ): Promise<readonly VisitOverride[]>;
}

export const VISIT_SCHEDULE = Symbol('VISIT_SCHEDULE');
