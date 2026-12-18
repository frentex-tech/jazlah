import { Inject, Injectable } from '@nestjs/common';
import { ADMIN_ACCESS_READER } from '@common/auth/admin-access-reader.constants';
import type { AdminAccess } from '@common/auth/admin-access.type';
import type { AdminAccessReader } from '@common/auth/admin-access-reader.interface';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

/** What the signed-in admin may open, for `me`: PERMISSION_DENIED when they are not an active staff member. */
@Injectable()
export class GetAdminAccessUseCase {
  constructor(
    @Inject(ADMIN_ACCESS_READER) private readonly reader: AdminAccessReader,
  ) {}

  async execute(userId: string): Promise<AdminAccess> {
    const access = await this.reader.accessOf(userId);
    if (access === null) {
      throw new AppError(ErrorCode.PERMISSION_DENIED);
    }
    return access;
  }
}
