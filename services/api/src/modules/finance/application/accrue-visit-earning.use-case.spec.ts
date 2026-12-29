import { Money } from '@common/money/money';
import type { VisitEarningEvent } from '../domain/visit-earning-event.type';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
  financeVendor,
} from './finance-use-cases.fake';

/** A 50.00 SAR visit fee of FINANCE_VENDOR_ID. */
function visitFee(changes: Partial<VisitEarningEvent> = {}): VisitEarningEvent {
  return {
    id: 'outbox-1',
    referenceType: 'visit-fee',
    referenceId: '44444444-4444-4444-8444-444444444444',
    vendorId: FINANCE_VENDOR_ID,
    gross: Money.of(5000),
    reference: 'VS-1001',
    ...changes,
  };
}

describe('AccrueVisitEarningUseCase', () => {
  it('records a sale with no order, net of VAT, minus commission at the store’s rate', async () => {
    const { accrueVisit, vendors, ledger, salesReport } =
      buildFinanceUseCases();
    vendors.vendors.set(
      FINANCE_VENDOR_ID,
      financeVendor({ commissionBasisPoints: 1000 }),
    );

    await accrueVisit.execute(visitFee());

    expect(ledger.entries).toHaveLength(1);
    expect(ledger.entries[0]).toMatchObject({
      kind: 'sale',
      referenceType: 'visit-fee',
      referenceId: visitFee().referenceId,
      orderId: null,
      orderNumber: null,
      reference: 'VS-1001',
    });
    expect(ledger.entries[0]?.sales.halalas).toBe(4348);
    expect(ledger.entries[0]?.commission.halalas).toBe(-435);
    expect(ledger.entries[0]?.net.halalas).toBe(3913);
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(3913);
    // Counted in sales, not as an order.
    const report = await salesReport.execute('2026-12-19', '2026-12-19', 'day');
    expect(report.total.orders).toBe(0);
    expect(report.total.sales.halalas).toBe(4348);
  });

  it('records each cause once however often it runs', async () => {
    const { accrueVisit, ledger } = buildFinanceUseCases();

    await accrueVisit.execute(visitFee());
    await accrueVisit.execute(visitFee({ id: 'outbox-2' }));
    await accrueVisit.execute(
      visitFee({ id: 'outbox-3', referenceType: 'visit-fee-credit' }),
    );

    expect(ledger.entries.map((entry) => entry.referenceType)).toEqual([
      'visit-fee',
      'visit-fee-credit',
    ]);
  });

  it('records nothing for an unknown store, the platform’s store or a zero amount', async () => {
    const { accrueVisit, vendors, ledger } = buildFinanceUseCases();
    await accrueVisit.execute(
      visitFee({ vendorId: '55555555-5555-4555-8555-555555555555' }),
    );
    vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor({ isPlatform: true }));
    await accrueVisit.execute(visitFee());
    vendors.vendors.set(FINANCE_VENDOR_ID, financeVendor());
    await accrueVisit.execute(visitFee({ gross: Money.zero() }));

    expect(ledger.entries).toHaveLength(0);
  });
});
