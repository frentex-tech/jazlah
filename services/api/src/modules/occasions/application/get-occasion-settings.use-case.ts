import { Inject, Injectable } from '@nestjs/common';
import type { OccasionSettings } from '../domain/occasion-settings.type';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';

/** The occasion rules (contract §9; the defaults until an admin saves them). */
@Injectable()
export class GetOccasionSettingsUseCase {
  constructor(
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
  ) {}

  execute(): Promise<OccasionSettings> {
    return this.settings.get();
  }
}
