import { Inject, Injectable } from '@nestjs/common';
import {
  VENDOR_REPOSITORY,
  type VendorRepository,
} from '../domain/ports/vendor.repository.port';

/** Read access to the platform vendor without the vendor media dependencies. */
@Injectable()
export class PlatformVendorIdentity {
  constructor(
    @Inject(VENDOR_REPOSITORY)
    private readonly vendors: Pick<VendorRepository, 'findPlatform'>,
  ) {}

  async platformVendorId(): Promise<string | null> {
    return (await this.vendors.findPlatform())?.id ?? null;
  }
}
