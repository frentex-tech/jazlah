/** A seller rejection's or a post removal's reason (contract §3.5); `reasonCode` is checked against its list by the DTO. */
export type DecisionReason = Readonly<{
  reasonCode: string | null;
  note: string | null;
}>;
