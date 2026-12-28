import type { PaymentRepository } from '@modules/payments';

/** Cancels a booking's payment attempt still `initiated` (its hold is let go); call under the booking's lock. */
export async function cancelOpenVisitPayment(
  payments: Pick<
    PaymentRepository,
    'listOfVisitBooking' | 'lockForWrite' | 'move'
  >,
  bookingId: string,
): Promise<void> {
  const [latest] = await payments.listOfVisitBooking(bookingId);
  if (latest?.status !== 'initiated') return;
  const locked = await payments.lockForWrite(latest.id);
  if (locked?.status === 'initiated') await payments.move(locked, 'cancelled');
}
