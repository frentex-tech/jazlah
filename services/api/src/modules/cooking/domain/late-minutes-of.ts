import type { CookingJob } from './cooking-job.type';

const MINUTE_MS = 60_000;

/** D-6: whole minutes from `dueAt` to `readyAt`, at least 0; null until ready and on a cancelled job. */
export function lateMinutesOf(
  job: Pick<CookingJob, 'status' | 'dueAt' | 'timestamps'>,
): number | null {
  const { readyAt } = job.timestamps;
  if (readyAt === null || job.status === 'cancelled') {
    return null;
  }
  return Math.max(
    0,
    Math.floor((readyAt.getTime() - job.dueAt.getTime()) / MINUTE_MS),
  );
}
