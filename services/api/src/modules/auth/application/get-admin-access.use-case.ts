import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_ACCESS_READER } from '@common/auth/admin-access-reader.constants';
import type { AdminAccess } from '@common/auth/admin-access.type';
import type { AdminAccessReader } from '@common/auth/admin-access-reader.interface';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import {
  PLATFORM_VENDOR,
  type PlatformVendor,
} from '../domain/ports/platform-vendor.port';

/** What the signed-in admin may open, and the platform store's id (whatever their areas), for `me`: PERMISSION_DENIED when they are not an active staff member. */
@Injectable()
export class GetAdminAccessUseCase {
  constructor(
    @Inject(ADMIN_ACCESS_READER) private readonly reader: AdminAccessReader,
    @Inject(PLATFORM_VENDOR) private readonly platform: PlatformVendor,
  ) {}

  async execute(
    userId: string,
  ): Promise<AdminAccess & { platformVendorId: string | null }> {
    const access = await this.reader.accessOf(userId);
    if (access === null) {
      throw new AppError(ErrorCode.PERMISSION_DENIED);
    }
    return {
      ...access,
      platformVendorId: await this.platform.platformVendorId(),
    };
  }
}
