export type CodSettlement = Readonly<{
  id: string;
  provider: string;
  reference: string;
  period: string;
  totalHalalas: number;
  status: 'pending' | 'settled';
  settledAt: Date | null;
  createdAt: Date;
  shipmentIds: readonly string[];
}>;
