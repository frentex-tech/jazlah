import { Money } from '@common/money/money';
import { RecordLedgerEntryUseCase } from '@modules/finance/application/record-ledger-entry.use-case';
import { SOLD_STATUSES } from '@modules/finance/application/sold-statuses.constants';
import { FINANCE_REFERENCE_TYPES } from '@modules/finance/domain/finance-reference-types.constants';
import { saleOf } from '@modules/finance/domain/sale-of';
import { PrismaVendorLedgerRepository } from '@modules/finance/infrastructure/prisma-vendor-ledger.repository';
import { planDemoOrders } from './plan-demo-orders';
import type { SeedContext } from './seed-context.type';
import { seedId } from './seed-id';

/**
 * The finance ledger of the demo orders (UI QA U-16): each demo order delivered or
 * collected at a partner store gets its sale entry, oldest hand-over first, with the
 * live figures (finance's `saleOf`: the items without VAT, minus the commission at the
 * order's rate; no coupon on a demo order, so the subtotal is the items) and written by
 * the live `RecordLedgerEntryUseCase` (account lock, once per order, balance after).
 * The entry is then dated at the hand-over, as the finance feed would have recorded it
 * then. The platform's own store has no ledger; the demo orders are cash on delivery
 * without refunds, so no refund entry. A second run records nothing.
 */
export async function seedDemoLedger(
  context: SeedContext,
  now: Date,
): Promise<void> {
  const { db, transactions, tally } = context;
  const sold = planDemoOrders(now)
    .flatMap((order) => {
      const last = order.history.at(-1);
      return last !== undefined && SOLD_STATUSES.includes(last.to)
        ? [{ id: seedId(`demo-order:${order.key}`), handedOverAt: last.at }]
        : [];
    })
    .sort((a, b) => a.handedOverAt.getTime() - b.handedOverAt.getTime());
  const rows = new Map(
    (
      await db.client.order.findMany({
        where: {
          id: { in: sold.map((order) => order.id) },
          vendor: { isPlatform: false },
        },
        select: {
          id: true,
          number: true,
          vendorId: true,
          subtotalHalalas: true,
          commissionBasisPoints: true,
        },
      })
    ).map((row) => [row.id, row]),
  );
  const record = new RecordLedgerEntryUseCase(
    new PrismaVendorLedgerRepository(db),
    transactions,
  );

  let created = 0;
  let existing = 0;
  for (const { id, handedOverAt } of sold) {
    const order = rows.get(id);
    if (order === undefined) continue;
    const { sales, commission } = saleOf(
      Money.of(Number(order.subtotalHalalas)),
      order.commissionBasisPoints,
    );
    const net = sales.add(commission);
    if (net.halalas === 0) continue;
    await transactions.run(async () => {
      const { entry, applied } = await record.execute({
        vendorId: order.vendorId,
        kind: 'sale',
        referenceType: FINANCE_REFERENCE_TYPES.orderSale,
        referenceId: order.id,
        orderId: order.id,
        orderNumber: order.number,
        reference: null,
        sales,
        commission,
        net,
        commissionBasisPoints: order.commissionBasisPoints,
        createdById: null,
      });
      if (!applied) {
        existing += 1;
        return;
      }
      await db.client.vendorLedgerEntry.update({
        where: { id: entry.id },
        data: { createdAt: handedOverAt },
      });
      created += 1;
    });
  }
  tally.add('demo ledger entries', created, existing);
}
