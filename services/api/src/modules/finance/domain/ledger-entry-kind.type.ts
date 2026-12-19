import type { LEDGER_ENTRY_KINDS } from './ledger-entry-kinds.constants';

/** What a vendor ledger entry records (LEDGER_ENTRY_KINDS). */
export type LedgerEntryKind = (typeof LEDGER_ENTRY_KINDS)[number];
