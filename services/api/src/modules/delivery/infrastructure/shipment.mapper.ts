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
    row: ShipmentRow & { history: ShipmentStatusHistory[] },
  ): Shipment {
    return {
      ...row,
      ...shipmentSnapshotsSchema.parse(row),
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
