/** Five attempts, jittered exponential delay, no immediate retry or infinite loop. */
export function deliveryRetryAt(
  at: Date,
  attempts: number,
  jitter: number,
): Date {
  return new Date(
    at.getTime() +
      Math.min(3_600_000, 60_000 * 2 ** Math.max(0, attempts - 1)) *
        (1 + jitter),
  );
}
