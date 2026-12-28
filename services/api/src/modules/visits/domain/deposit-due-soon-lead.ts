const HOUR_MS = 3_600_000;

/** How long before `depositDueAt` the due-soon notice goes (animals.md §7, C12): max(1 h, min(6 h, depositPayHours / 2)), in ms. */
export function depositDueSoonLead(depositPayHours: number): number {
  return Math.max(
    HOUR_MS,
    Math.min(6 * HOUR_MS, (depositPayHours * HOUR_MS) / 2),
  );
}
