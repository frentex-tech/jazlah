import type { FinanceStaff } from '../ports/finance-staff.port';

/** FinanceStaff in memory (unit tests only): the names in `names`, by user id. */
export class InMemoryFinanceStaff implements FinanceStaff {
  readonly names = new Map<string, string>();

  namesOf(userIds: readonly string[]): Promise<ReadonlyMap<string, string>> {
    return Promise.resolve(
      new Map(
        userIds.flatMap((id) => {
          const name = this.names.get(id);
          return name === undefined ? [] : [[id, name] as const];
        }),
      ),
    );
  }
}
