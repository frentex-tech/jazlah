/**
 * Answers whether a customer is blocked. Declared here so the organisation status guard
 * depends on an interface (R1); the auth module binds it under CUSTOMER_STATUS_CHECKER.
 * Reads the database on each call: a block takes effect at once (QA2 A-24).
 */
export interface CustomerStatusChecker {
  /** True when an admin blocked the user; false for an active or unknown user. */
  isBlocked(userId: string): Promise<boolean>;
}
