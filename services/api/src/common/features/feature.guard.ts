import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FEATURE_FLAG_READER } from './feature-flag-reader.constants';
import type { FeatureFlagReader } from './feature-flag-reader.interface';
import { FEATURE_METADATA_KEY } from './feature-metadata-key.constants';

/**
 * Refuses the request with FEATURE_DISABLED (`details.feature`) while the flag on its route
 * or controller is off. A guard runs before the body is validated, so a flagged route is
 * FEATURE_DISABLED whatever it is sent (QA F-1). In common, on the global
 * FEATURE_FLAG_READER, so a module the settings module cannot be imported into uses it too.
 */
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const flag = this.reflector.getAllAndOverride<string | undefined>(
      FEATURE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (flag !== undefined && !(await this.flags.isEnabled(flag))) {
      throw new AppError(ErrorCode.FEATURE_DISABLED, {
        details: { feature: flag },
      });
    }
    return true;
  }
}
