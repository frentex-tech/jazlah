/** The carcasses of a request: the sum of its lines' quantities. */
export function countOccasionCarcasses(
  lines: readonly Readonly<{ quantity: number }>[],
): number {
  return lines.reduce((total, line) => total + line.quantity, 0);
}
