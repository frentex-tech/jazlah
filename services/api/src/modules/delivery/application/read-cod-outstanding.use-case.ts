import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';
import type { CodOutstanding } from '../domain/cod-outstanding.type';
@Injectable()
export class ReadCodOutstandingUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY) private readonly shipments: ShipmentRepository,
    private readonly transactions: TransactionRunner,
  ) {}
  execute(): Promise<CodOutstanding> {
    return this.transactions.run(() => this.shipments.outstanding(), {
      isolationLevel: 'RepeatableRead',
    });
  }
}
