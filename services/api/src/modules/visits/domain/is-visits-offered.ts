import type { VendorVisitConfig } from './vendor-visit-config.type';

/** Customers can see and book the vendor now (§3.5 `offered`, plus not suspended). */
export function isVisitsOffered(config: VendorVisitConfig): boolean {
  return config.active && config.visitsEnabled && config.farm !== null;
}
