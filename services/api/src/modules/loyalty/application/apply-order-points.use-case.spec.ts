import { FixedClock } from '@common/time/fixed-clock.fake';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryOrderPointsFeed } from '../domain/fakes/in-memory-order-points-feed.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import type { OrderPointsEvent } from '../domain/order-points-event.type';
import { ApplyOrderPointsUseCase } from './apply-order-points.use-case';

const USER = 'user-1';
const NOW = new Date('2026-12-18T10:00:00Z');

function setup(enabled = true) {
  const ledger = new InMemoryPointsLedger(() => NOW);
  const feed = new InMemoryOrderPointsFeed();
  const feature = new FixedLoyaltyFeature(enabled);
  const useCase = new ApplyOrderPointsUseCase(
    ledger,
    new InMemoryLoyaltySettings(),
    feature,
    feed,
    { run: (work) => work() },
    new FixedClock(NOW),
  );
  return { ledger, feed, useCase };
}

function event(
  status: OrderPointsEvent['status'],
  id = `feed-${status}`,
): OrderPointsEvent {
  return { id, userId: USER, orderId: 'order-1', status, baseHalalas: 19_999 };
}

describe('ApplyOrderPointsUseCase', () => {
  it('earns a point per riyal on delivery, expiring 365 Riyadh days later, and completes the entry', async () => {
    const { ledger, feed, useCase } = setup();
    await useCase.execute(event('delivered'));
    expect(ledger.rows).toMatchObject([
      {
        type: 'earn',
        points: 199,
        balanceAfterPoints: 199,
        orderId: 'order-1',
        expiresAt: new Date('2027-12-17T21:00:00Z'),
        idempotencyKey: 'earn:order-1',
      },
    ]);
    expect(ledger.balances.get(USER)).toBe(199);
    expect(feed.completed).toEqual(['feed-delivered']);
  });

  it('earns once per order (collected after delivered, or a replay)', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(event('delivered'));
    await useCase.execute(event('delivered', 'feed-again'));
    await useCase.execute(event('collected'));
    expect(ledger.rows).toHaveLength(1);
  });

  it('earns nothing while the flag is off, but completes the entry', async () => {
    const { ledger, feed, useCase } = setup(false);
    await useCase.execute(event('delivered'));
    expect(ledger.rows).toEqual([]);
    expect(feed.completed).toEqual(['feed-delivered']);
  });

  it('takes back what a cancelled or returned order earned, once', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(event('delivered'));
    await useCase.execute(event('returned'));
    await useCase.execute(event('cancelled'));
    expect(ledger.rows.map((row) => [row.type, row.points])).toEqual([
      ['earn', 199],
      ['reversal', -199],
    ]);
    expect(ledger.balances.get(USER)).toBe(0);
  });

  it('takes back at most the balance when points were spent', async () => {
    const { ledger, useCase } = setup();
    await useCase.execute(event('delivered'));
    ledger.balances.set(USER, 50);
    await useCase.execute(event('cancelled'));
    expect(ledger.rows[1]).toMatchObject({ type: 'reversal', points: -50 });
    expect(ledger.balances.get(USER)).toBe(0);
  });

  it('does nothing for a cancelled order that earned nothing', async () => {
    const { ledger, feed, useCase } = setup();
    await useCase.execute(event('cancelled'));
    expect(ledger.rows).toEqual([]);
    expect(feed.completed).toEqual(['feed-cancelled']);
  });
});
