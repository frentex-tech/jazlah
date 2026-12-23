import type { OccasionSettings } from '../occasion-settings.type';

export const OCCASION_SETTINGS = Symbol('OCCASION_SETTINGS');

/** The occasion rules (the `occasion_settings` singleton); the defaults until it exists. */
export interface OccasionSettingsRepository {
  get(): Promise<OccasionSettings>;
  /** Replaces the rules whole; the id of the settings row (what the audit log names). */
  replace(settings: OccasionSettings): Promise<string>;
}
