import { Inject, Injectable } from '@nestjs/common';
import type { CharitySettings } from '../domain/charity-settings.type';
import {
  CHARITY_SETTINGS,
  type CharitySettingsRepository,
} from '../domain/ports/charity-settings.repository.port';

/** The Sahm Al-Khair rules (the defaults until an admin saves them). */
@Injectable()
export class GetCharitySettingsUseCase {
  constructor(
    @Inject(CHARITY_SETTINGS)
    private readonly settings: Pick<CharitySettingsRepository, 'get'>,
  ) {}

  execute(): Promise<CharitySettings> {
    return this.settings.get();
  }
}
