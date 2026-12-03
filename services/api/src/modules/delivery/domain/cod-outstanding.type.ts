export type CodOutstanding = Readonly<{
  totalHalalas: number;
  items: readonly {
    shipmentId: string;
    orderId: string;
    provider: string;
    amountHalalas: number;
    settlementId: string | null;
  }[];
}>;
