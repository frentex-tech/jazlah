/**
 * Where earlier seeds put the approved applications and their partner vendors (before the
 * demo moved to Makkah and Taif, 2026-11-30), by SeedVendorApplication key. seedVendors
 * moves a seeded row to its new city and point only while it is still exactly here, so a
 * location an admin changed stays and a second run changes nothing.
 */
export const RETIRED_VENDOR_LOCATIONS: Readonly<
  Record<
    string,
    Readonly<{ city: string; latitude: number; longitude: number }>
  >
> = {
  nokhba: { city: 'الرياض', latitude: 24.7136, longitude: 46.6753 },
  wadi: { city: 'الرياض', latitude: 24.5734, longitude: 46.7507 },
  najd: { city: 'الرياض', latitude: 24.7743, longitude: 46.7386 },
  souq: { city: 'جدة', latitude: 21.4858, longitude: 39.1925 },
};
