/**
 * The points of the Riyadh addresses earlier seeds gave the seeded customers (before the
 * demo moved to Makkah and Taif, 2026-11-30). seedCustomers deletes a customer's row at
 * one of these points when no order refers to it, so an existing staging database
 * converges; an address a person added stays, since its point is never exactly one of these.
 */
export const RETIRED_ADDRESS_POINTS: readonly Readonly<{
  latitude: number;
  longitude: number;
}>[] = [
  { latitude: 24.8121, longitude: 46.6112 },
  { latitude: 24.6903, longitude: 46.6851 },
  { latitude: 24.7351, longitude: 46.7728 },
  { latitude: 24.8273, longitude: 46.6401 },
  { latitude: 24.7564, longitude: 46.6372 },
  { latitude: 24.8652, longitude: 46.6648 },
  { latitude: 24.7042, longitude: 46.7003 },
];
