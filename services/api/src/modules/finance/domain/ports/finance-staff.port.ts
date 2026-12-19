export const FINANCE_STAFF = Symbol('FINANCE_STAFF');

/** The names of admins (staff's export), for who paid a payout. */
export interface FinanceStaff {
  /** Each name by user id; unknown ids are left out. */
  namesOf(userIds: readonly string[]): Promise<ReadonlyMap<string, string>>;
}
