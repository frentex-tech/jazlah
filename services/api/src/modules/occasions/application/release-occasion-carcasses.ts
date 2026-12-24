import type { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionDayBookings } from '../domain/ports/occasion-day-bookings.port';

/**
 * Gives a cancelled order's carcasses back on the request's event day, once per order
 * (`runOnce('occasion-release', orderId)`, never below zero): the order subscriber and the
 * quote-expiry job's safety net share the key. Inside the caller's transaction.
 */
export async function releaseOccasionCarcasses(
  sources: Readonly<{
    idempotency: Pick<IdempotencyRunner, 'runOnce'>;
    bookings: Pick<OccasionDayBookings, 'release'>;
  }>,
  orderId: string,
  request: Pick<OccasionRequest, 'eventDate' | 'lines'>,
): Promise<void> {
  await sources.idempotency.runOnce('occasion-release', orderId, async () => {
    await sources.bookings.release(
      request.eventDate,
      countOccasionCarcasses(request.lines),
    );
    return { released: true };
  });
}
