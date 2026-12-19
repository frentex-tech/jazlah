import { Inject, Injectable } from '@nestjs/common';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FINANCE_REFERENCE_TYPES } from '../domain/finance-reference-types.constants';
import type { OrderRefundEvent } from '../domain/order-refund-event.type';
import { ORDER_SALES, type OrderSales } from '../domain/ports/order-sales.port';
import {
  VENDOR_LEDGER,
  type VendorLedgerRepository,
} from '../domain/ports/vendor-ledger.repository.port';
import { refundShareOf } from '../domain/refund-share-of';
import { AccrueOrderSaleUseCase } from './accrue-order-sale.use-case';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';
import { SOLD_STATUSES } from './sold-statuses.constants';
import { UNSOLD_STATUSES } from './unsold-statuses.constants';

/**
 * Takes a refund's share back from its order's sale (FIN-API-1), once per refund, under
 * the store's account lock: the sales it refunds and the commission on them, at most
 * what is still recorded for the order. The sale is recorded first if it is not yet
 * (an order delivered before finance existed). True when the refund is done with:
 * recorded, nothing to take back, or an order never sold (cancelled, returned, unknown).
 * False while the order is still on its way, so the refund waits for its sale.
 */
@Injectable()
export class ReverseOrderRefundUseCase {
  constructor(
    @Inject(ORDER_SALES) private readonly orders: OrderSales,
    @Inject(VENDOR_LEDGER) private readonly ledger: VendorLedgerRepository,
    private readonly accrue: AccrueOrderSaleUseCase,
    private readonly record: RecordLedgerEntryUseCase,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  async execute(refund: OrderRefundEvent): Promise<boolean> {
    const order = await this.orders.saleOf(refund.orderId);
    if (order === null || UNSOLD_STATUSES.includes(order.status)) return true;
    if (!SOLD_STATUSES.includes(order.status)) return false;
    await this.transactions.run(async () => {
      await this.accrue.execute(order.orderId);
      await this.ledger.lockAccount(order.vendorId);
      const recorded = await this.ledger.findByReference(
        FINANCE_REFERENCE_TYPES.orderRefund,
        refund.refundId,
      );
      if (recorded !== null) return;
      const { sales, commission } = refundShareOf(
        refund.amount,
        await this.ledger.orderAmounts(order.orderId),
        order.commissionBasisPoints,
      );
      const net = sales.add(commission);
      if (net.halalas === 0) return;
      await this.record.execute({
        vendorId: order.vendorId,
        kind: 'refund',
        referenceType: FINANCE_REFERENCE_TYPES.orderRefund,
        referenceId: refund.refundId,
        orderId: order.orderId,
        orderNumber: order.orderNumber,
        reference: refund.reason,
        sales,
        commission,
        net,
        commissionBasisPoints: order.commissionBasisPoints,
        createdById: null,
      });
    });
    return true;
  }
}
