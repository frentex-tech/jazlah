/** Injection token of the PlatformVendor port. */
export const PLATFORM_VENDOR = Symbol('PLATFORM_VENDOR');

/** Jazlah's own store (the vendors module). */
export interface PlatformVendor {
  /** Its vendor id; null before it is created. */
  platformVendorId(): Promise<string | null>;
}
