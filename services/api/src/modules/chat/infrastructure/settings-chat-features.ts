import { Injectable } from '@nestjs/common';
import { FeatureFlagsService } from '@modules/settings';
import type { ChatFeatures } from '../domain/ports/chat-features.port';

/** `ChatFeatures` on the feature flags, read on every call. */
@Injectable()
export class SettingsChatFeatures implements ChatFeatures {
  constructor(private readonly flags: FeatureFlagsService) {}

  isEnabled(feature: 'chat' | 'feed'): Promise<boolean> {
    return this.flags.isEnabled(feature);
  }
}
