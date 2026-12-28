/** A Google Maps directions link to a point (D7): works on every platform, no key needed. */
export function visitDirectionsUrl(
  latitude: number,
  longitude: number,
): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
}
