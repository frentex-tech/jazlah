import type { WalletEntry } from './wallet-entry.type';

/** A recorded movement: `applied` false when its cause had moved the balance before (`entry` is that first one). */
export type RecordedMovement = Readonly<{
  entry: WalletEntry;
  applied: boolean;
}>;
