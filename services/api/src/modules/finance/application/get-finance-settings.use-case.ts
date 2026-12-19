import { Inject, Injectable } from '@nestjs/common';
import type { FinanceSettings } from '../domain/finance-settings.type';
import {
  FINANCE_SETTINGS,
  type FinanceSettingsRepository,
} from '../domain/ports/finance-settings.repository.port';

/** The finance settings: the default commission and the payout day. */
@Injectable()
export class GetFinanceSettingsUseCase {
  constructor(
    @Inject(FINANCE_SETTINGS)
    private readonly settings: FinanceSettingsRepository,
  ) {}

  execute(): Promise<FinanceSettings> {
    return this.settings.get();
  }
}
