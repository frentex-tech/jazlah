/** One Adha line as a season day checks it: its cut and whether it is cooked. */
export type AdhaDemandLine = Readonly<{
  lineId: string;
  cuttingStyleId: string | null;
  cooked: boolean;
}>;
