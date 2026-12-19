import type { WALLET_TRANSACTION_KINDS } from './wallet-transaction-kinds.constants';

/** Why a wallet balance moved. */
export type WalletTransactionKind = (typeof WALLET_TRANSACTION_KINDS)[number];
