/** Minutes since Riyadh midnight as `HH:mm`: 420 is `'07:00'`. */
export function toTimeOfDay(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}
