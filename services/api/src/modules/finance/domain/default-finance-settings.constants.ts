import type { FinanceSettings } from './finance-settings.type';

/** The finance settings while none are saved (docs/delivery/v1.1-operating-defaults.md): 12%, payouts on Sunday. */
export const DEFAULT_FINANCE_SETTINGS: FinanceSettings = {
  defaultCommissionBasisPoints: 1200,
  payoutDay: 'sunday',
  minPayoutHalalas: 10_000,
};
