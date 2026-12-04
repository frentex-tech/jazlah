export type NewCodSettlement = Readonly<{
  provider: string;
  reference: string;
  period: string;
  shipmentIds: readonly string[];
}>;
