/** Injection token of StaffSessions, bound by the auth module (global, so staff needs no import of it). */
export const STAFF_SESSIONS = Symbol('STAFF_SESSIONS');

/** The sessions of staff (admin and kitchen users), which the auth module keeps. */
export interface StaffSessions {
  /**
   * Ends every session of the user in `audience` (admin staff; kitchen users, KIT-API-1)
   * for good, inside the caller's transaction: their refresh tokens are refused and their
   * access tokens too, even after a reactivation.
   */
  endAll(
    userId: string,
    at: Date,
    audience: 'admin' | 'kitchen',
  ): Promise<void>;

  /**
   * Whether the user ever signed in to the customer app: every customer record (orders,
   * addresses, wallet) starts with such a session, and ended ones are kept.
   */
  hasSignedInAsCustomer(userId: string): Promise<boolean>;
}
