/** A vendor's farm pin (visits.md §3.2); the directions URL is built from it. */
export type VisitFarm = Readonly<{
  latitude: number;
  longitude: number;
  address: string | null;
}>;
