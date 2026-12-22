import { Money } from '@common/money/money';
import { InMemoryVendorPayouts } from '../domain/fakes/in-memory-vendor-payouts.fake';
import { CountPayoutsAwaitingApprovalUseCase } from './count-payouts-awaiting-approval.use-case';

const payout = (vendorId: string, status: 'scheduled' | 'on_hold') => ({
  vendorId,
  amount: Money.of(1_000),
  status,
  periodStart: '2026-12-07',
  periodEnd: '2026-12-13',
  scheduledFor: '2026-12-20',
});

describe('CountPayoutsAwaitingApprovalUseCase', () => {
  it('counts every store’s scheduled payouts, not held or paid ones', async () => {
    const payouts = new InMemoryVendorPayouts();
    await payouts.createIfAbsent(payout('a', 'scheduled'));
    await payouts.createIfAbsent(payout('b', 'scheduled'));
    await payouts.createIfAbsent(payout('c', 'scheduled'));
    await payouts.createIfAbsent(payout('d', 'on_hold'));
    await payouts.markPaid('payout-3', {
      transferRef: 'T-1',
      paidAt: new Date('2026-12-20T10:00:00.000Z'),
      paidById: 'admin',
    });

    await expect(
      new CountPayoutsAwaitingApprovalUseCase(payouts).execute(),
    ).resolves.toBe(2);
  });
});
