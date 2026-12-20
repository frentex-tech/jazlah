import { Money } from '@common/money/money';
import { capPayouts } from './cap-payouts';
import type { Payout } from './payout.type';

function payout(id: string, halalas: number): Payout {
  return {
    id,
    number: id,
    vendorId: 'v',
    amount: Money.of(halalas),
    status: 'on_hold',
    periodStart: '2026-12-13',
    periodEnd: '2026-12-19',
    scheduledFor: '2026-12-20',
    transferRef: null,
    paidAt: null,
    paidById: null,
    createdAt: new Date('2026-12-20T00:00:00.000Z'),
  };
}

describe('capPayouts', () => {
  it('caps a payout to a balance that dropped (QA: 20769 held, balance 17073)', () => {
    const p = payout('a', 20769);
    expect(capPayouts([p], Money.of(17073))).toEqual([
      { payout: p, amount: Money.of(17073) },
    ]);
  });

  it('leaves payouts the balance covers, and never raises one', () => {
    expect(capPayouts([payout('a', 100)], Money.of(100))).toEqual([]);
    expect(capPayouts([payout('a', 100)], Money.of(500))).toEqual([]);
  });

  it('gives the balance to the oldest first, the rest to nothing', () => {
    const [a, b, c] = [payout('a', 300), payout('b', 300), payout('c', 300)];
    expect(capPayouts([a, b, c], Money.of(400))).toEqual([
      { payout: b, amount: Money.of(100) },
      { payout: c, amount: Money.zero() },
    ]);
  });

  it('pays nothing from a balance at or below zero', () => {
    const p = payout('a', 1);
    expect(capPayouts([p], Money.of(-50))).toEqual([
      { payout: p, amount: Money.zero() },
    ]);
  });
});
