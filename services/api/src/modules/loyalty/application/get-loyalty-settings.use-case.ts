import { Inject, Injectable } from '@nestjs/common';
import type { LoyaltySettings } from '../domain/loyalty-settings.type';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';

/** The loyalty rules, for the admin. */
@Injectable()
export class GetLoyaltySettingsUseCase {
  constructor(
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
  ) {}

  execute(): Promise<LoyaltySettings> {
    return this.settings.get();
  }
}
