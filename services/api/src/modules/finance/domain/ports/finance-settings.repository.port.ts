import type { FinanceSettings } from '../finance-settings.type';

export const FINANCE_SETTINGS = Symbol('FINANCE_SETTINGS');

/** The finance settings (table `finance_settings`, one row). */
export interface FinanceSettingsRepository {
  /** The saved settings; the defaults while none are saved. */
  get(): Promise<FinanceSettings>;

  /** Saves the settings; the id of the settings row (what the audit log names). */
  save(settings: FinanceSettings): Promise<string>;
}
