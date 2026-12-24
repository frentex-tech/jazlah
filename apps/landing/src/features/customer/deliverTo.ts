/** The address an order goes to: the first of `wanted` we deliver to, then the default one, then any. */
export function deliverTo<A extends { id: string; isCovered: boolean; isDefault: boolean }>(
  addresses: readonly A[],
  ...wanted: (string | null | undefined)[]
): A | null {
  const covered = addresses.filter((a) => a.isCovered);
  for (const id of wanted) {
    const match = id && covered.find((a) => a.id === id);
    if (match) return match;
  }
  return covered.find((a) => a.isDefault) ?? covered[0] ?? null;
}
