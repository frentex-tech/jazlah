/** Whether a banner or pop-up shows at `now`: switched on, and now within [startsAt, endsAt). */
export function isLive(
  row: Readonly<{
    isActive: boolean;
    startsAt: Date | null;
    endsAt: Date | null;
  }>,
  now: Date,
): boolean {
  return (
    row.isActive &&
    (row.startsAt === null || row.startsAt <= now) &&
    (row.endsAt === null || row.endsAt > now)
  );
}
