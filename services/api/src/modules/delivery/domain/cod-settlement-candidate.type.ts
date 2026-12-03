import type { ShipmentStatus } from './shipment-status.type';
export type CodSettlementCandidate = Readonly<{
  provider: string;
  status: ShipmentStatus;
  collectedHalalas: number | null;
  reserved: boolean;
}>;
