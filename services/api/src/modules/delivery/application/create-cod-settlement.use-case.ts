import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { CodSettlement } from '../domain/cod-settlement.type';
import type { NewCodSettlement } from '../domain/new-cod-settlement.type';
import { DELIVERY_AUDIT } from '../domain/delivery-audit.constants';
@Injectable()
export class CreateCodSettlementUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
    private readonly audit: AuditLogWriter,
  ) {}
  execute(input: NewCodSettlement, actorId: string): Promise<CodSettlement> {
    return this.transactions.run(async () => {
      const row = await this.shipments.createSettlement(input);
      await this.audit.write({
        actorId,
        action: DELIVERY_AUDIT.settlementCreated,
        entity: 'cod-settlement',
        entityId: row.id,
        metadata: { totalHalalas: row.totalHalalas },
      });
      return row;
    });
  }
}
