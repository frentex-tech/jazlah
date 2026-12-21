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
      order: {
        number: string;
        fulfilmentDate: Date;
        windowStart: string | null;
        windowEnd: string | null;
      };
    },
  ): Shipment {
    const { order, ...shipment } = row;
    return {
      ...shipment,
      orderNumber: order.number,
      // A date column: midnight UTC of the Riyadh day.
      deliveryDate: order.fulfilmentDate.toISOString().slice(0, 10),
      window:
        order.windowStart === null || order.windowEnd === null
          ? null
          : { start: order.windowStart, end: order.windowEnd },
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
