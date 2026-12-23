import type { KitchenAccess } from '@modules/users';

/**
 * A kitchen's supervisor (its earliest-invited active user, or null) and how many active
 * users it has, from its accesses in any order.
 */
export function kitchenStaffingOf(accesses: readonly KitchenAccess[]): {
  supervisor: { name: string } | null;
  usersCount: number;
} {
  const active = accesses
    .filter((access) => access.isActive)
    .sort((a, b) => a.invitedAt.getTime() - b.invitedAt.getTime());
  const first = active[0];
  return {
    supervisor: first === undefined ? null : { name: first.name },
    usersCount: active.length,
  };
}
