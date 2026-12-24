/**
 * Answers whether a kitchen user's access is still on. Declared here so the organisation
 * status guard depends on an interface (R1); the auth module binds it under
 * KITCHEN_ACCESS_CHECKER. Reads the database on each call: a deactivation takes effect at
 * once (contract kitchens.md §5.8).
 */
export interface KitchenAccessChecker {
  /** True while the user has active kitchen access to `kitchenId`; false otherwise. */
  isActive(userId: string, kitchenId: string): Promise<boolean>;
}
