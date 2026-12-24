/** Whether a customer may still cancel: not an Eid al-Adha order (null), or `now ≤ cancelUntil` (contract §4.6). */
export function isAdhaCancelOpen(
  terms: Readonly<{ cancelUntil: Date }> | null,
  now: Date,
): boolean {
  return terms === null || now <= terms.cancelUntil;
}
