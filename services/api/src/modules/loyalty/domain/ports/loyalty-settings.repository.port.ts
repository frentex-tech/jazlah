import type { LoyaltySettings } from '../loyalty-settings.type';

export const LOYALTY_SETTINGS = Symbol('LOYALTY_SETTINGS');

/** The loyalty rules (table `loyalty_settings`). */
export interface LoyaltySettingsRepository {
  /** The saved rules; the defaults while none are saved. */
  get(): Promise<LoyaltySettings>;

  /** Saves the rules; the id of the settings row (what the audit log names). */
  save(settings: LoyaltySettings): Promise<string>;
}
