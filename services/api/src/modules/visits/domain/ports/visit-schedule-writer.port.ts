import type { VendorVisitChanges } from '../vendor-visit-changes.type';
import type { VisitOverrideScope } from '../visit-override-scope.type';
import type { VisitOverride } from '../visit-override.type';
import type { VisitSettings } from '../visit-settings.type';

/** Writes what decides a vendor's visit slots (D3); bookings are never touched (D4). */
export interface VisitScheduleWriter {
  /** Replaces the admin settings whole; answers the settings row id (for the audit). */
  replaceSettings(settings: VisitSettings): Promise<string>;
  /** False for an unknown vendor. */
  updateVendor(vendorId: string, changes: VendorVisitChanges): Promise<boolean>;
  /** Sets or replaces the override of `override`'s weekday or date. */
  putOverride(vendorId: string, override: VisitOverride): Promise<void>;
  /** Removes it; nothing happens when there is none. */
  deleteOverride(vendorId: string, scope: VisitOverrideScope): Promise<void>;
}

export const VISIT_SCHEDULE_WRITER = Symbol('VISIT_SCHEDULE_WRITER');
