/** Minutes since midnight as `HH:mm`: 960 is `'16:00'`. */
export function toVisitTimeOfDay(minute: number): string {
  const hours = String(Math.floor(minute / 60)).padStart(2, '0');
  return `${hours}:${String(minute % 60).padStart(2, '0')}`;
}
