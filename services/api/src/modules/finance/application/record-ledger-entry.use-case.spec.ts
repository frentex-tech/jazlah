import { Money } from '@common/money/money';
import type { NewLedgerEntry } from '../domain/new-ledger-entry.type';
import {
  buildFinanceUseCases,
  FINANCE_VENDOR_ID,
} from './finance-use-cases.fake';

function entry(net: number, referenceId: string): NewLedgerEntry {
  return {
    vendorId: FINANCE_VENDOR_ID,
    kind: 'adjustment',
    referenceType: 'test',
    referenceId,
    orderId: null,
    orderNumber: null,
    reference: null,
    sales: Money.zero(),
    commission: Money.zero(),
    net: Money.of(net),
    commissionBasisPoints: null,
    createdById: null,
  };
}

describe('RecordLedgerEntryUseCase', () => {
  it('opens the account on its first entry and moves the balance by the net', async () => {
    const { record, ledger } = buildFinanceUseCases();

    const { entry: first, applied } = await record.execute(entry(5000, 'a'));
    const second = await record.execute(entry(-2000, 'b'));

    expect(applied).toBe(true);
    expect(first.balanceAfter.halalas).toBe(5000);
    expect(second.entry.balanceAfter.halalas).toBe(3000);
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(3000);
  });

  it('records a cause once, answering the first entry', async () => {
    const { record, ledger } = buildFinanceUseCases();
    const first = await record.execute(entry(5000, 'a'));

    const again = await record.execute(entry(5000, 'a'));

    expect(again).toEqual({ entry: first.entry, applied: false });
    expect(ledger.entries).toHaveLength(1);
  });

  it('corrects with a new entry, leaving the original as it was', async () => {
    const { record, ledger } = buildFinanceUseCases();
    const original = await record.execute(entry(5000, 'a'));

    await record.execute(entry(-500, 'correction-of-a'));

    expect(ledger.entries[0]).toEqual(original.entry);
    // The cached balance equals the entries summed.
    expect((await ledger.balanceOf(FINANCE_VENDOR_ID)).halalas).toBe(
      Money.sum(ledger.entries.map((row) => row.net)).halalas,
    );
  });

  it('refuses an entry that moves nothing', () => {
    const { record } = buildFinanceUseCases();

    expect(() => record.execute(entry(0, 'a'))).toThrow(RangeError);
  });
});
