import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { ListPointsTransactionsUseCase } from './list-points-transactions.use-case';
import { earnEntry } from './loyalty-test-entry.fake';

describe('ListPointsTransactionsUseCase', () => {
  it('lists only the customer’s entries', async () => {
    const ledger = new InMemoryPointsLedger();
    const expiresAt = new Date('2027-01-01T00:00:00Z');
    await ledger.append(earnEntry('u1', 10, expiresAt), 10);
    await ledger.append(earnEntry('u2', 20, expiresAt), 20);
    const page = await new ListPointsTransactionsUseCase(ledger).execute('u1', {
      cursor: null,
      limit: 20,
    });
    expect(page.items.map((entry) => entry.points)).toEqual([10]);
    expect(page.nextCursor).toBeNull();
  });
});
