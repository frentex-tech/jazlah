/** The number an animal shows (animals.md §3.1): `AN-` + at least 6 digits, `AN-000123`. */
export function formatAnimalNumber(number: number): string {
  return `AN-${String(number).padStart(6, '0')}`;
}
