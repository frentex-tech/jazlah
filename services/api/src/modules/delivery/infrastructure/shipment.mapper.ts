import { Money } from '@common/money/money';
import type {
  Shipment as ShipmentRow,
  ShipmentStatusHistory,
  CodSettlement as SettlementRow,
  CodSettlementItem,
} from '@infra/database/generated/prisma/client';
import type { Shipment } from '../domain/shipment.type';
import type { CodSettlement } from '../domain/cod-settlement.type';
import { shipmentSnapshotsSchema } from './shipment-snapshots.schema';

export class ShipmentMapper {
  static shipment(
    row: ShipmentRow & {
      history: ShipmentStatusHistory[];
      order: { number: string };
    },
  ): Shipment {
    const { order, windowStart, windowEnd, ...shipment } = row;
    return {
      ...shipment,
      orderNumber: order.number,
      // A date column: midnight UTC of the Riyadh day.
      deliveryDate: row.deliveryDate.toISOString().slice(0, 10),
      window:
        windowStart === null || windowEnd === null
          ? null
          : { start: windowStart, end: windowEnd },
      ...shipmentSnapshotsSchema.parse(shipment),
      codAmountHalalas: Money.of(Number(row.codAmountHalalas)).halalas,
      lastLocation: null,
    };
  }
  static settlement(
    row: SettlementRow & { items: CodSettlementItem[] },
  ): CodSettlement {
    return {
      ...row,
      totalHalalas: Money.of(Number(row.totalHalalas)).halalas,
      shipmentIds: row.items.map((item) => item.shipmentId),
    };
  }
}
