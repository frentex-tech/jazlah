/** Metres as the API sends a distance: kilometres rounded to 0.1 (feed.md §3.2); null stays null. */
export function toDistanceKm(meters: number | null): number | null {
  return meters === null ? null : Math.round(meters / 100) / 10;
}
