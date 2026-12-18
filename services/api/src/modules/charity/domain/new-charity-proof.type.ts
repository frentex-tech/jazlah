import type { CharityProof } from './charity-proof.type';

/** A proof to store, with the uploaded file it came from. */
export type NewCharityProof = CharityProof & Readonly<{ mediaId: string }>;
