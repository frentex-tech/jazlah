import { Money } from '@common/money/money';
import type { OrderRefundEvent } from '../domain/order-refund-event.type';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
  orderSale,
} from './finance-use-cases.fake';

const SUNDAY = new Date('2026-12-20T09:00:00.000Z');
const MONDAY = new Date('2026-12-21T09:00:00.000Z');

function refund(halalas: number, refundId = 'refund-1'): OrderRefundEvent {
  return {
    id: `outbox-${refundId}`,
    refundId,
    orderId: 'a',
    amount: Money.of(halalas),
    reason: 'Missing item',
  };
}

/** A suspended store with a held 563.20 SAR payout made on Sunday. */
async function heldPayout() {
  const kit = buildFinanceUseCases();
  kit.vendors.vendors.set(
    FINANCE_VENDOR_ID,
    financeVendor({ suspended: true }),
  );
  kit.orders.sales.set('a', orderSale({ orderId: 'a' }));
  await kit.accrue.execute('a');
  kit.clock.set(SUNDAY);
  await kit.schedule.execute();
  return kit;
}

describe('CapUnpaidPayoutsUseCase', () => {
  it('lowers a held payout to the balance a refund left, on release, audited (QA M-6)', async () => {
    const kit = await heldPayout();
    kit.ledger.now = MONDAY;
    await kit.reverse.execute(refund(11500));
    const balance = await kit.ledger.balanceOf(FINANCE_VENDOR_ID);
    kit.vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor());
    kit.clock.set(MONDAY);

    await kit.schedule.execute();

    expect(balance.halalas).toBeLessThan(56320);
    expect(kit.payouts.rows).toEqual([
      expect.objectContaining({ status: 'scheduled', amount: balance }),
    ]);
    expect(kit.audit.rows).toContainEqual(
      expect.objectContaining({
        actorId: null,
        action: 'finance.payout.capped',
        entityId: 'payout-1',
        entityLabel: 'P-0001',
        before: { amountHalalas: '56320' },
        after: { amountHalalas: String(balance.halalas) },
        metadata: {
          vendorId: FINANCE_VENDOR_ID,
          balanceHalalas: balance.halalas,
          removed: false,
        },
      }),
    );
  });

  it('removes a payout nothing is left for, audited', async () => {
    const kit = await heldPayout();
    kit.ledger.now = MONDAY;
    await kit.reverse.execute(refund(73600));
    kit.clock.set(MONDAY);

    await kit.schedule.execute();

    expect(kit.payouts.rows).toEqual([]);
    expect(kit.audit.rows).toContainEqual(
      expect.objectContaining({
        action: 'finance.payout.capped',
        after: { amountHalalas: '0' },
        metadata: expect.objectContaining({ removed: true }) as unknown,
      }),
    );
  });

  it('changes nothing while the balance covers the payouts', async () => {
    const kit = await heldPayout();
    kit.clock.set(MONDAY);

    await kit.schedule.execute();

    expect(kit.payouts.rows[0]?.amount.halalas).toBe(56320);
    expect(kit.audit.rows).toEqual([]);
  });
});
