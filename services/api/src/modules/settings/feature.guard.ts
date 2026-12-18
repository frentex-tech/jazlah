import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FEATURE_METADATA_KEY } from './feature-metadata-key.constants';
import type { FeatureFlag } from './feature-flag.type';
import { FeatureFlagsService } from './feature-flags.service';

/** Refuses the request with FEATURE_DISABLED while the flag on its route or controller is off. */
@Injectable()
export class FeatureGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly flags: FeatureFlagsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const flag = this.reflector.getAllAndOverride<FeatureFlag | undefined>(
      FEATURE_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (flag !== undefined) {
      await this.flags.assertEnabled(flag);
    }
    return true;
  }
}
