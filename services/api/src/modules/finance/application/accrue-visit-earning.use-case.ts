import { Inject, Injectable } from '@nestjs/common';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import { saleOf } from '../domain/sale-of';
import type { VisitEarningEvent } from '../domain/visit-earning-event.type';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';

/**
 * Records a visit fee, credited visit fee or animal deposit in its store's ledger as a
 * sale with no order, once per cause: the amount without VAT, minus Jazlah's commission
 * at the store's current rate. Nothing for an unknown store, the platform's own store,
 * or a zero sale. Joins the caller's transaction. The rate is read when recorded (the
 * feed runs every few minutes), not when visits wrote the event: no order holds a rate here.
 */
@Injectable()
export class AccrueVisitEarningUseCase {
  constructor(
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    private readonly record: RecordLedgerEntryUseCase,
  ) {}

  async execute(event: VisitEarningEvent): Promise<void> {
    const vendor = (await this.vendors.byIds([event.vendorId])).get(
      event.vendorId,
    );
    if (vendor === undefined || vendor.isPlatform) return;
    const { sales, commission } = saleOf(
      event.gross,
      vendor.commissionBasisPoints,
    );
    const net = sales.add(commission);
    if (net.halalas === 0) return;
    await this.record.execute({
      vendorId: event.vendorId,
      kind: 'sale',
      referenceType: event.referenceType,
      referenceId: event.referenceId,
      orderId: null,
      orderNumber: null,
      reference: event.reference,
      sales,
      commission,
      net,
      commissionBasisPoints: vendor.commissionBasisPoints,
      createdById: null,
    });
  }
}
