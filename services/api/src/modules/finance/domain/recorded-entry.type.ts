import type { LedgerEntry } from './ledger-entry.type';

/** The entry of a cause, and whether this call recorded it (false: it was already there). */
export type RecordedEntry = Readonly<{ entry: LedgerEntry; applied: boolean }>;
