/** Audit log actions of the finance module. */
export const FINANCE_AUDIT_ACTIONS = {
  settingsUpdated: 'finance.settings.updated',
  payoutPaid: 'finance.payout.paid',
  payoutCapped: 'finance.payout.capped',
  ledgerAdjusted: 'finance.ledger.adjusted',
} as const;
