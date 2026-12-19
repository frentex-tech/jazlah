import type { LedgerEntry } from '../domain/ledger-entry.type';

/** A ledger entry, and whether a paid payout covers it (a payout entry always is). */
export type LedgerEntryView = LedgerEntry & Readonly<{ settled: boolean }>;
