import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { CodSettlement } from '../domain/cod-settlement.type';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';
@Injectable()
export class SettleCodSettlementUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
  ) {}
  execute(id: string, actorId: string): Promise<CodSettlement> {
    return this.transactions.run(async () => {
      const row = await this.shipments.settle(id);
      await this.audit.write({
        actorId,
        action: DELIVERY_AUDIT.settled,
        entity: 'cod-settlement',
        entityId: row.id,
      });
      return row;
    });
  }
}
