import type { CharityProofFile } from '../charity-proof-file.type';

export const CHARITY_PROOF_FILES = Symbol('CHARITY_PROOF_FILES');

/** The uploaded files an admin offers as proof (the media module). */
export interface CharityProofFiles {
  /** The files among `ids` that exist, any order. */
  find(ids: readonly string[]): Promise<CharityProofFile[]>;
}
