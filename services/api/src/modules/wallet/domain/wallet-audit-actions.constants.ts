/** The audit actions of the wallet module (AuditLogWriter): every admin adjustment, keyed by the customer. */
export const WALLET_AUDIT = {
  adjusted: { action: 'wallet.wallet.adjusted', entity: 'customer' },
} as const;
