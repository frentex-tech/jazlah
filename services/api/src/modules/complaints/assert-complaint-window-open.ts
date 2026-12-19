import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

const HOUR_MS = 3_600_000;

/**
 * A complaint can be sent from the moment the order was delivered or collected (the
 * last such entry of its history) until `windowHours` after it; before or after:
 * COMPLAINT_WINDOW_CLOSED.
 */
export function assertComplaintWindowOpen(
  history: readonly Readonly<{ to: string; at: Date }>[],
  windowHours: number,
  now: Date,
): void {
  const received = history.findLast(
    (entry) => entry.to === 'delivered' || entry.to === 'collected',
  );
  if (
    received === undefined ||
    now.getTime() > received.at.getTime() + windowHours * HOUR_MS
  ) {
    throw new AppError(ErrorCode.COMPLAINT_WINDOW_CLOSED);
  }
}
