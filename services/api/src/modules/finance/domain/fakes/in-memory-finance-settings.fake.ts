import { DEFAULT_FINANCE_SETTINGS } from '../default-finance-settings.constants';
import type { FinanceSettings } from '../finance-settings.type';
import type { FinanceSettingsRepository } from '../ports/finance-settings.repository.port';

/** FinanceSettingsRepository in memory (unit tests only), starting from the defaults. */
export class InMemoryFinanceSettings implements FinanceSettingsRepository {
  readonly id = '00000000-0000-4000-8000-0000000f1a5e';

  constructor(public settings: FinanceSettings = DEFAULT_FINANCE_SETTINGS) {}

  get(): Promise<FinanceSettings> {
    return Promise.resolve(this.settings);
  }

  save(settings: FinanceSettings): Promise<string> {
    this.settings = settings;
    return Promise.resolve(this.id);
  }
}
