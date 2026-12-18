import { FixedPointsOrderReferences } from '../domain/fakes/fixed-points-order-references.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { ListPointsTransactionsUseCase } from './list-points-transactions.use-case';
import { earnEntry } from './loyalty-test-entry.fake';

describe('ListPointsTransactionsUseCase', () => {
  const expiresAt = new Date('2027-01-01T00:00:00Z');
  const references = new FixedPointsOrderReferences({
    'order-1': { number: 'JZ-261218-0001', amountHalalas: 19_150 },
  });

  it('lists only the customer’s entries', async () => {
    const ledger = new InMemoryPointsLedger();
    await ledger.append(earnEntry('u1', 10, expiresAt), 10);
    await ledger.append(earnEntry('u2', 20, expiresAt), 20);
    const { page } = await new ListPointsTransactionsUseCase(
      ledger,
      references,
    ).execute('u1', { cursor: null, limit: 20 });
    expect(page.items.map((entry) => entry.points)).toEqual([10]);
    expect(page.nextCursor).toBeNull();
  });

  it('names the orders the entries are about, and only those', async () => {
    const ledger = new InMemoryPointsLedger();
    await ledger.append(
      {
        ...earnEntry('u1', 191, expiresAt, 'earn:order-1'),
        orderId: 'order-1',
      },
      191,
    );
    await ledger.append(
      { ...earnEntry('u1', 5, expiresAt, 'earn:gone'), orderId: 'gone' },
      196,
    );
    await ledger.append(earnEntry('u1', 50, expiresAt, 'bonus:story'), 246);
    const { orders } = await new ListPointsTransactionsUseCase(
      ledger,
      references,
    ).execute('u1', { cursor: null, limit: 20 });
    expect([...orders.entries()]).toEqual([
      ['order-1', { number: 'JZ-261218-0001', amountHalalas: 19_150 }],
    ]);
  });
});
