import type { VisitEarning } from '../visit-earning.type';
import type { VisitEarnings } from '../ports/visit-earnings.port';

/** VisitEarnings that records each entry once per cause, as the outbox key does (unit tests only). */
export class RecordedVisitEarnings implements VisitEarnings {
  readonly entries: VisitEarning[] = [];

  earned(entry: VisitEarning): Promise<void> {
    if (
      !this.entries.some(
        (e) =>
          e.referenceType === entry.referenceType &&
          e.referenceId === entry.referenceId,
      )
    )
      this.entries.push(entry);
    return Promise.resolve();
  }
}
