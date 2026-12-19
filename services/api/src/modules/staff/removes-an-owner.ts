/** Whether a change takes an active owner away: demoted, or deactivated. The last one is ROLE_LOCKED. */
export function removesAnOwner(
  before: Readonly<{ isOwner: boolean; active: boolean }>,
  after: Readonly<{ isOwner: boolean; active: boolean }>,
): boolean {
  return before.isOwner && before.active && !(after.isOwner && after.active);
}
