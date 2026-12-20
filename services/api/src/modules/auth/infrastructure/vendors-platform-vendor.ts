import { Injectable } from '@nestjs/common';
import { VendorDirectory } from '@modules/vendors';
import type { PlatformVendor } from '../domain/ports/platform-vendor.port';

/** The platform vendor through the vendors module's VendorDirectory. */
@Injectable()
export class VendorsPlatformVendor implements PlatformVendor {
  constructor(private readonly directory: VendorDirectory) {}

  platformVendorId(): Promise<string | null> {
    return this.directory.platformVendorId();
  }
}
