import { Inject, Injectable } from '@nestjs/common';
import { FINANCE_REFERENCE_TYPES } from '../domain/finance-reference-types.constants';
import {
  FINANCE_VENDORS,
  type FinanceVendors,
} from '../domain/ports/finance-vendors.port';
import { ORDER_SALES, type OrderSales } from '../domain/ports/order-sales.port';
import { saleOf } from '../domain/sale-of';
import { RecordLedgerEntryUseCase } from './record-ledger-entry.use-case';
import { SOLD_STATUSES } from './sold-statuses.constants';

/**
 * Records an order's sale in its store's ledger (FIN-API-1), once per order: its items
 * without VAT, minus Jazlah's commission at the order's rate. Nothing for an unknown
 * order, one not delivered or collected, the platform's own store, or a zero sale.
 * Joins the caller's transaction.
 */
@Injectable()
export class AccrueOrderSaleUseCase {
  constructor(
    @Inject(ORDER_SALES) private readonly orders: OrderSales,
    @Inject(FINANCE_VENDORS) private readonly vendors: FinanceVendors,
    private readonly record: RecordLedgerEntryUseCase,
  ) {}

  async execute(orderId: string): Promise<void> {
    const order = await this.orders.saleOf(orderId);
    if (order === null || !SOLD_STATUSES.includes(order.status)) return;
    const vendor = (await this.vendors.byIds([order.vendorId])).get(
      order.vendorId,
    );
    if (vendor === undefined || vendor.isPlatform) return;
    const { sales, commission } = saleOf(
      order.itemsGross,
      order.commissionBasisPoints,
    );
    const net = sales.add(commission);
    if (net.halalas === 0) return;
    await this.record.execute({
      vendorId: order.vendorId,
      kind: 'sale',
      referenceType: FINANCE_REFERENCE_TYPES.orderSale,
      referenceId: order.orderId,
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      reference: null,
      sales,
      commission,
      net,
      commissionBasisPoints: order.commissionBasisPoints,
      createdById: null,
    });
  }
}
