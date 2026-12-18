import type { CharitySettings } from '../charity-settings.type';

export const CHARITY_SETTINGS = Symbol('CHARITY_SETTINGS');

/** The Sahm Al-Khair rules (table `charity_settings`); the defaults until saved. */
export interface CharitySettingsRepository {
  get(): Promise<CharitySettings>;
  /** Saves the rules; the id of the settings row (what the audit log names). */
  save(settings: CharitySettings): Promise<string>;
}
