import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';

const HOUR_MS = 3_600_000;

/**
 * Whether a complaint can be sent now: from the moment the order was delivered or
 * collected (the last such entry of its history) until `windowHours` after it, that
 * last millisecond included.
 */
export function isComplaintWindowOpen(
  history: readonly Readonly<{ to: string; at: Date }>[],
  windowHours: number,
  now: Date,
): boolean {
  const received = history.findLast(
    (entry) => entry.to === 'delivered' || entry.to === 'collected',
  );
  return (
    received !== undefined &&
    now.getTime() <= received.at.getTime() + windowHours * HOUR_MS
  );
}

/** COMPLAINT_WINDOW_CLOSED unless `isComplaintWindowOpen`. */
export function assertComplaintWindowOpen(
  history: readonly Readonly<{ to: string; at: Date }>[],
  windowHours: number,
  now: Date,
): void {
  if (!isComplaintWindowOpen(history, windowHours, now)) {
    throw new AppError(ErrorCode.COMPLAINT_WINDOW_CLOSED);
  }
}
