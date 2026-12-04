/** A validated ISO BMFF box extent; byte offsets are within the known object size. */
export type IsoBox = Readonly<{ type: string; payload: number; end: number }>;
