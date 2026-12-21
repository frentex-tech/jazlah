import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Shipment } from '../shipment.type';
import type { ShipmentStatus } from '../shipment-status.type';
import type { NewShipment } from '../new-shipment.type';
import type { ShipmentListFilter } from '../shipment-list-filter.type';
import type { CodOutstanding } from '../cod-outstanding.type';
import type { CodTotals } from '../cod-totals.type';
import type { CodSettlement } from '../cod-settlement.type';
import type { NewCodSettlement } from '../new-cod-settlement.type';

export const SHIPMENT_REPOSITORY = Symbol('SHIPMENT_REPOSITORY');
/** All writes require the order lock first, except settlement which never locks an order. */
export interface ShipmentRepository {
  find(id: string, vendorId?: string): Promise<Shipment | null>;
  activeOfOrder(orderId: string): Promise<Shipment | null>;
  list(filter: ShipmentListFilter, page: PageRequest): Promise<Page<Shipment>>;
  create(input: NewShipment): Promise<Shipment>;
  countOfOrder(orderId: string): Promise<number>;
  change(
    id: string,
    status: ShipmentStatus,
    actorId: string | null,
    courier?: { courierName: string; courierPhone: string },
  ): Promise<Shipment>;
  claimDispatch(id: string): Promise<boolean>;
  recordDispatch(id: string, externalId: string | null): Promise<void>;
  outstanding(): Promise<CodOutstanding>;
  /** The cash couriers collected for the order, over all its shipments, in halalas. */
  collectedOf(orderId: string): Promise<number>;
  /** Cash collected in [from, to) and the part settled (finance's COD report). */
  codTotals(from: Date, to: Date): Promise<CodTotals>;
  createSettlement(input: NewCodSettlement): Promise<CodSettlement>;
  settle(id: string): Promise<CodSettlement>;
}
