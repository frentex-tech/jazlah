import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import { ExpirePointsUseCase } from './expire-points.use-case';

const EARNED_AT = new Date('2025-12-01T10:00:00Z');
const EXPIRES_AT = new Date('2026-12-01T21:00:00Z');

async function ledgerWith(spent: number) {
  let now = EARNED_AT;
  const ledger = new InMemoryPointsLedger(() => now);
  await ledger.append(
    {
      userId: 'u1',
      type: 'earn',
      points: 300,
      orderId: 'o1',
      note: null,
      expiresAt: EXPIRES_AT,
      idempotencyKey: 'earn:o1',
    },
    300,
  );
  if (spent > 0)
    await ledger.append(
      {
        userId: 'u1',
        type: 'admin_debit',
        points: -spent,
        orderId: null,
        note: 'x',
        expiresAt: null,
        idempotencyKey: 'admin:k',
      },
      300 - spent,
    );
  now = new Date('2026-12-02T08:00:00Z');
  return ledger;
}

function useCaseFor(ledger: InMemoryPointsLedger, now: Date) {
  return new ExpirePointsUseCase(
    ledger,
    { run: (work) => work() },
    new FixedClock(now),
  );
}

describe('ExpirePointsUseCase', () => {
  it('expires the unspent points past their date, once a day', async () => {
    const ledger = await ledgerWith(100);
    const useCase = useCaseFor(ledger, new Date('2026-12-02T08:00:00Z'));
    await useCase.execute();
    await useCase.execute();
    expect(ledger.rows.filter((row) => row.type === 'expire')).toMatchObject([
      {
        points: -200,
        balanceAfterPoints: 0,
        idempotencyKey: 'expire:u1:2026-12-02',
      },
    ]);
    expect(ledger.balances.get('u1')).toBe(0);
  });

  it('expires nothing before the date', async () => {
    const ledger = await ledgerWith(0);
    await useCaseFor(ledger, new Date('2026-12-01T20:59:59Z')).execute();
    expect(ledger.rows.filter((row) => row.type === 'expire')).toEqual([]);
  });

  it('skips a customer who spent everything', async () => {
    const ledger = await ledgerWith(300);
    await useCaseFor(ledger, new Date('2026-12-02T08:00:00Z')).execute();
    expect(ledger.rows.filter((row) => row.type === 'expire')).toEqual([]);
  });
});
