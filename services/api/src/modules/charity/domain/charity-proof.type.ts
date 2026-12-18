import type { CHARITY_PROOF_KINDS } from './charity-proof-kinds.constants';

/** One photo or video of an executed sacrifice, at its public URL. */
export type CharityProof = Readonly<{
  kind: (typeof CHARITY_PROOF_KINDS)[number];
  url: string;
}>;
