export const OCCASION_PLATFORM_PRODUCTS = Symbol('OCCASION_PLATFORM_PRODUCTS');

/** Which products are the platform vendor's: the only ones the occasion settings may offer. */
export interface OccasionPlatformProducts {
  /** Whether every product exists and is the platform vendor's; false while there is no platform vendor. */
  allPlatformProducts(productIds: readonly string[]): Promise<boolean>;
}
