export const OCCASION_ACTOR_NAMES = Symbol('OCCASION_ACTOR_NAMES');

/** The names a timeline shows for its actors. */
export interface OccasionActorNames {
  /**
   * By user id: a customer's full name (customers module) and a staff member's name
   * (staff module); a user without one is left out.
   */
  namesOf(
    ids: Readonly<{
      customers: readonly string[];
      admins: readonly string[];
    }>,
  ): Promise<ReadonlyMap<string, string>>;
}
