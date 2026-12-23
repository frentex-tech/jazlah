import type { OccasionActorNames } from '../ports/occasion-actor-names.port';

/** OccasionActorNames from a fixed map of user id to name (unit tests only). */
export class FixedOccasionActorNames implements OccasionActorNames {
  constructor(readonly names: Record<string, string> = {}) {}

  namesOf(
    ids: Readonly<{ customers: readonly string[]; admins: readonly string[] }>,
  ): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        [...ids.customers, ...ids.admins].flatMap((id) => {
          const name = this.names[id];
          return name === undefined ? [] : [[id, name] as const];
        }),
      ),
    );
  }
}
