import { FixedClock } from '@common/time/fixed-clock.fake';
import { FixedLoyaltyFeature } from '../domain/fakes/fixed-loyalty-feature.fake';
import { FixedPointsOrderRefunds } from '../domain/fakes/fixed-points-order-refunds.fake';
import { InMemoryLoyaltySettings } from '../domain/fakes/in-memory-loyalty-settings.fake';
import { InMemoryOrderPointsFeed } from '../domain/fakes/in-memory-order-points-feed.fake';
import { InMemoryPointsLedger } from '../domain/fakes/in-memory-points-ledger.fake';
import type { OrderPointsEvent } from '../domain/order-points-event.type';
import { ApplyOrderPointsUseCase } from './apply-order-points.use-case';
import { RedeemOrderPointsUseCase } from './redeem-order-points.use-case';

const USER = 'user-1';
const NOW = new Date('2026-12-18T10:00:00Z');

function setup(enabled = true, balance = 0) {
  const ledger = new InMemoryPointsLedger(() => NOW);
  if (balance > 0) ledger.balances.set(USER, balance);
  const feed = new InMemoryOrderPointsFeed();
  const feature = new FixedLoyaltyFeature(enabled);
  const refunds = new FixedPointsOrderRefunds();
  const useCase = new ApplyOrderPointsUseCase(
    ledger,
    new InMemoryLoyaltySettings(),
    feature,
    feed,
    refunds,
    { run: (work) => work() },
    new FixedClock(NOW),
  );
  return { ledger, feed, feature, refunds, useCase };
}

function event(
  status: Exclude<OrderPointsEvent['status'], 'refunded'>,
  id = `feed-${status}`,
  baseHalalas = 19_999,
): OrderPointsEvent {
  return { id, userId: USER, orderId: 'order-1', status, baseHalalas };
}

/** Items 6,400 earn 64 points; the delivery fee is 1,234 (QA finding M-1). */
const ITEMS = 6_400;

/** Refund `refundId` succeeded, the order's refunds then adding up to `refundedHalalas`. */
async function refund(
  { refunds, useCase }: ReturnType<typeof setup>,
  refundId: string,
  refundedHalalas: number,
): Promise<void> {
  refunds.share = { baseHalalas: ITEMS, refundedHalalas };
  await useCase.execute({
    id: `feed-${refundId}`,
    userId: USER,
    orderId: 'order-1',
    status: 'refunded',
    refundId,
  });
}

function reversals(ledger: InMemoryPointsLedger): [string, number][] {
  return ledger.rows
    .filter((row) => row.type === 'reversal')
    .map((row) => [row.idempotencyKey, row.points]);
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
  it('gives back the points redeemed on a cancelled order, once, expiring as new points do, even with the flag off', async () => {
    const { ledger, useCase } = setup(false, 1_000);
    await new RedeemOrderPointsUseCase(ledger).execute(USER, 'order-1', 600);
    await useCase.execute(event('cancelled'));
    await useCase.execute(event('cancelled', 'feed-again'));
    expect(ledger.rows.slice(1)).toMatchObject([
      {
        type: 'reversal',
        points: 600,
        balanceAfterPoints: 1_000,
        expiresAt: new Date('2027-12-17T21:00:00Z'),
        idempotencyKey: 'reversal:redeem:order-1',
      },
    ]);
    expect(ledger.balances.get(USER)).toBe(1_000);
  });

  it('gives back the redeemed points before taking back what a returned order earned', async () => {
    const { ledger, useCase } = setup(true, 600);
    await new RedeemOrderPointsUseCase(ledger).execute(USER, 'order-1', 600);
    await useCase.execute(event('delivered'));
    await useCase.execute(event('returned'));
    expect(ledger.rows.map((row) => [row.idempotencyKey, row.points])).toEqual([
      ['redeem:order-1', -600],
      ['earn:order-1', 199],
      ['reversal:redeem:order-1', 600],
      ['reversal:earn:order-1', -199],
    ]);
    expect(ledger.balances.get(USER)).toBe(600);
  });

  describe('a refund of a delivered order', () => {
    async function delivered(enabled = true) {
      const kit = setup(enabled);
      kit.feature.enabled = true;
      await kit.useCase.execute(event('delivered', 'feed-delivered', ITEMS));
      kit.feature.enabled = enabled;
      return kit;
    }

    it('takes back everything it earned when the whole order is refunded, and completes the entry', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', ITEMS + 1_234);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -64],
      ]);
      expect(kit.ledger.balances.get(USER)).toBe(0);
      expect(kit.feed.completed).toEqual(['feed-delivered', 'feed-refund-1']);
    });

    it('takes back the share of the items a partial refund reaches, rounded down', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', 3_250);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -32],
      ]);
      expect(kit.ledger.balances.get(USER)).toBe(32);
    });

    it('takes back all of it over two partial refunds that add up to the whole order', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', 3_250);
      await refund(kit, 'refund-2', ITEMS + 1_234);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -32],
        ['reversal:refund:refund-2', -32],
      ]);
      expect(kit.ledger.balances.get(USER)).toBe(0);
    });

    it('takes back once per refund, however often it is applied', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', 3_200);
      await refund(kit, 'refund-1', 3_200);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -32],
      ]);
    });

    it('takes back nothing for the delivery fee once the items are refunded', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', ITEMS);
      await refund(kit, 'refund-2', ITEMS + 1_234);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -64],
      ]);
    });

    it('still takes back while the flag is off', async () => {
      const kit = await delivered(false);
      await refund(kit, 'refund-1', 3_200);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -32],
      ]);
    });

    it('takes back nothing from an order that earned nothing', async () => {
      const kit = setup();
      await refund(kit, 'refund-1', ITEMS);
      expect(kit.ledger.rows).toEqual([]);
      expect(kit.feed.completed).toEqual(['feed-refund-1']);
    });

    it('takes back at most the balance when points were spent', async () => {
      const kit = await delivered();
      kit.ledger.balances.set(USER, 10);
      await refund(kit, 'refund-1', 3_200);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -10],
      ]);
      expect(kit.ledger.balances.get(USER)).toBe(0);
    });

    it('leaves a return only what the refunds did not take, and a refund after it nothing', async () => {
      const kit = await delivered();
      await refund(kit, 'refund-1', 3_200);
      await kit.useCase.execute(event('returned', 'feed-returned', ITEMS));
      await refund(kit, 'refund-2', ITEMS);
      expect(reversals(kit.ledger)).toEqual([
        ['reversal:refund:refund-1', -32],
        ['reversal:earn:order-1', -32],
      ]);
      expect(kit.ledger.balances.get(USER)).toBe(0);
    });
  });
});
