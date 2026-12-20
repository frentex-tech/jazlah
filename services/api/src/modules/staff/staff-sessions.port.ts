/** Injection token of StaffSessions, bound by the auth module (global, so staff needs no import of it). */
export const STAFF_SESSIONS = Symbol('STAFF_SESSIONS');

/** The staff member's admin sessions, which the auth module keeps. */
export interface StaffSessions {
  /**
   * Ends every admin session of the user for good, inside the caller's transaction: their
   * refresh tokens are refused and their access tokens too, even after a reactivation.
   */
  endAll(userId: string, at: Date): Promise<void>;
}
