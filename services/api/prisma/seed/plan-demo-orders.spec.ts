import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { ORDER_TRANSITION_RULES } from '../../src/modules/orders/domain/order-state-machine';
import { DEMO_ORDER_DAYS, planDemoOrders } from './plan-demo-orders';

const NOW = new Date('2026-11-30T12:00:00.000Z'); // 15:00 in Riyadh

describe('planDemoOrders', () => {
  const orders = planDemoOrders(NOW);

  it('plans 10 to 18 orders on each of the last 14 Riyadh days, about 200 in all', () => {
    const days = new Map<string, number>();
    for (const order of orders) {
      const day = RiyadhCalendar.dateOf(order.placedAt);
      expect(order.key.startsWith(`${day}:`)).toBe(true);
      days.set(day, (days.get(day) ?? 0) + 1);
    }
    expect([...days.keys()]).toHaveLength(DEMO_ORDER_DAYS);
    expect(days.has('2026-11-17')).toBe(true);
    expect(days.has('2026-11-30')).toBe(true);
    for (const count of days.values()) {
      expect(count).toBeGreaterThanOrEqual(10);
      expect(count).toBeLessThanOrEqual(18);
    }
    expect(orders.length).toBeGreaterThanOrEqual(150);
    expect(orders.length).toBeLessThanOrEqual(250);
    expect(new Set(orders.map((order) => order.key)).size).toBe(orders.length);
  });

  it('plans the same orders on a second run the same day', () => {
    const later = planDemoOrders(new Date(NOW.getTime() + 3_600_000));
    expect(later.map((order) => order.key)).toEqual(orders.map((o) => o.key));
    expect(later.map((order) => order.vendor)).toEqual(
      orders.map((o) => o.vendor),
    );
  });

  it('moves every order only as the state machine allows, never after now, nothing due after today', () => {
    for (const order of orders) {
      expect(order.history[0]).toMatchObject({ from: null, to: 'new' });
      expect(order.history[0]?.at).toEqual(order.placedAt);
      for (const move of order.history.slice(1)) {
        const allowed = ORDER_TRANSITION_RULES.some(
          (rule) =>
            rule.from === move.from &&
            rule.to === move.to &&
            rule.fulfilment !== 'pickup',
        );
        expect(allowed).toBe(true);
      }
      for (const [index, move] of order.history.entries()) {
        expect(move.at.getTime()).toBeLessThanOrEqual(NOW.getTime());
        const before = order.history[index - 1];
        if (before !== undefined) {
          expect(move.at.getTime()).toBeGreaterThan(before.at.getTime());
        }
      }
      expect(order.fulfilmentDate <= '2026-11-30').toBe(true);
      expect(order.cancelReason !== null).toBe(
        order.history.at(-1)?.to === 'cancelled',
      );
    }
  });

  it('ends past days mostly delivered, some cancelled, and leaves today’s open', () => {
    const lastOf = (day: string) =>
      orders
        .filter((order) => order.key.startsWith(`${day}:`))
        .map((order) => order.history.at(-1)?.to);
    const past = orders
      .filter((order) => order.fulfilmentDate < '2026-11-29')
      .map((order) => order.history.at(-1)?.to);
    const delivered = past.filter((status) => status === 'delivered').length;
    expect(delivered / past.length).toBeGreaterThan(0.8);
    expect(past).toContain('cancelled');
    const today = lastOf('2026-11-30');
    expect(today.some((s) => s !== 'delivered' && s !== 'cancelled')).toBe(
      true,
    );
  });

  it('gives the development customer four finished orders spread over the days, even at 00:00', () => {
    for (const now of [NOW, new Date('2026-11-29T21:00:00.000Z')]) {
      const own = planDemoOrders(now).filter(
        (o) => o.customer === 'dev-customer',
      );
      expect(own).toHaveLength(4);
      expect(new Set(own.map((o) => o.key.slice(0, 10))).size).toBe(4);
      for (const order of own) {
        expect(['delivered', 'cancelled']).toContain(order.history.at(-1)?.to);
      }
    }
    expect(new Set(orders.map((o) => o.customer)).size).toBeGreaterThan(2);
  });
});
