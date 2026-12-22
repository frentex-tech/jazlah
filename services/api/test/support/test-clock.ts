import type { Clock } from '@modules/auth/domain/ports/clock.port';

/**
 * The auth module's clock for e2e tests: the real time plus an offset a test moves
 * forward, to make codes and tokens expire and resend waits pass without sleeping, or
 * sets to an instant (a Riyadh midnight) that time then runs on from.
 */
export class TestClock implements Clock {
  private offsetMs = 0;

  now(): Date {
    return new Date(Date.now() + this.offsetMs);
  }

  advanceSeconds(seconds: number): void {
    this.offsetMs += seconds * 1000;
  }

  /** From now on, time runs on from `instant`. */
  set(instant: Date): void {
    this.offsetMs = instant.getTime() - Date.now();
  }

  /**
   * Moves forward, if needed, so the next `hours` cross neither a Riyadh midnight nor
   * the 12:00 order cut-off: a suite that picks a day and then moves time on would
   * otherwise find that day closed when it runs just before either one.
   */
  keepClearOfDayChanges(hours: number): void {
    const RIYADH_MS = 3 * 3_600_000;
    const HALF_DAY_MS = 12 * 3_600_000;
    const MARGIN_MS = 5 * 60_000;
    const local = this.now().getTime() + RIYADH_MS;
    const sinceChange = local % HALF_DAY_MS;
    if (sinceChange < MARGIN_MS) {
      this.advanceSeconds((MARGIN_MS - sinceChange) / 1000);
    } else if (sinceChange + hours * 3_600_000 > HALF_DAY_MS) {
      this.advanceSeconds((HALF_DAY_MS - sinceChange + MARGIN_MS) / 1000);
    }
  }
}
