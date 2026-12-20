import type { PaymentRepository } from '@modules/payments';

/** Cancels a contribution's payment attempt still `initiated` (its hold is being let go); call under the contribution's lock. */
export async function cancelOpenCharityPayment(
  payments: Pick<
    PaymentRepository,
    'latestOfCharityContribution' | 'lockForWrite' | 'move'
  >,
  contributionId: string,
): Promise<void> {
  const latest = await payments.latestOfCharityContribution(contributionId);
  if (latest?.status !== 'initiated') return;
  const locked = await payments.lockForWrite(latest.id);
  if (locked?.status === 'initiated') await payments.move(locked, 'cancelled');
}
