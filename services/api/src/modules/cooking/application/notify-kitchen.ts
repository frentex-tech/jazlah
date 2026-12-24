import { runAfterCommit } from '@infra/database/run-after-commit';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import type { Realtime } from '@infra/realtime/realtime.port';

/**
 * Tells room `kitchen:{kitchenId}` that one of its jobs was given to it (`assigned`) or
 * changed (`updated`), with `{ jobId }` only, once the transaction commits (contract
 * kitchens.md §7). A hint: the board polls anyway.
 */
export function notifyKitchen(
  realtime: Pick<Realtime, 'emitTo'>,
  kitchenId: string,
  event: 'assigned' | 'updated',
  jobId: string,
): void {
  runAfterCommit(() =>
    realtime.emitTo(
      `kitchen:${kitchenId}`,
      event === 'assigned'
        ? REALTIME_EVENTS.kitchenJobAssigned
        : REALTIME_EVENTS.kitchenJobUpdated,
      { jobId },
    ),
  );
}
