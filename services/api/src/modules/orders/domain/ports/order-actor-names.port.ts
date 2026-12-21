export const ORDER_ACTOR_NAMES = Symbol('ORDER_ACTOR_NAMES');

/**
 * The names of the staff behind an order's timeline entries. Bound by the staff module,
 * which owns staff names (orders cannot import it).
 */
export interface OrderActorNames {
  /** The name per user id: a staff member's name, else the user's phone (an admin from `pnpm admin:create`); an unknown user is left out. */
  namesOf(userIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
