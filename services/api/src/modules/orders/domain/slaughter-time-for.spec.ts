import { slaughterTimeFor } from './slaughter-time-for';
import type { Order } from './order.type';
const NOW = new Date('2026-12-03T10:00:00Z');
const PAST = new Date('2026-12-03T09:00:00Z');
const BASE = {
  carcasses: 0,
  orderType: 'ready_meat',
  slaughteredAt: null,
} as Order;
describe('slaughterTimeFor', () => {
  it('requires a slaughter time for carcass counts and explicitly carcass/Adha orders', () => {
    for (const order of [
      { ...BASE, carcasses: 1 },
      { ...BASE, orderType: 'carcass' as const },
      { ...BASE, orderType: 'adha' as const },
    ]) {
      expect(() =>
        slaughterTimeFor(order, 'preparing', undefined, NOW),
      ).toThrow('SLAUGHTER_TIME_REQUIRED');
      expect(slaughterTimeFor(order, 'preparing', PAST, NOW)).toBe(PAST);
    }
  });
  it('allows optional proof for ready meat and preserves a recorded canonical time', () => {
    expect(slaughterTimeFor(BASE, 'preparing', undefined, NOW)).toBeUndefined();
    expect(
      slaughterTimeFor(
        { ...BASE, carcasses: 1, slaughteredAt: PAST },
        'preparing',
        undefined,
        NOW,
      ),
    ).toBe(PAST);
    expect(slaughterTimeFor(BASE, 'preparing', NOW, NOW)).toBe(NOW);
    expect(
      slaughterTimeFor(
        { ...BASE, slaughteredAt: PAST },
        'ready',
        undefined,
        NOW,
      ),
    ).toBeUndefined();
  });
  it.each([new Date('invalid'), new Date('2026-12-03T10:00:00.001Z')])(
    'rejects invalid/future slaughter time %s',
    (at) => {
      expect(() => slaughterTimeFor(BASE, 'preparing', at, NOW)).toThrow(
        'SLAUGHTER_TIME_INVALID',
      );
    },
  );
  it('accepts a supplied time only on the move to preparing', () =>
    expect(() => slaughterTimeFor(BASE, 'ready', PAST, NOW)).toThrow(
      'SLAUGHTER_TIME_INVALID',
    ));
});
