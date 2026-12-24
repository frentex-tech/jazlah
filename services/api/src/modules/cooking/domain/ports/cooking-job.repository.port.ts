import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CookingJob } from '../cooking-job.type';
import type { CookingJobChanges } from '../cooking-job-changes.type';
import type { CookingJobStatus } from '../cooking-job-status.type';
import type { NewCookingJob } from '../new-cooking-job.type';

export const COOKING_JOB_REPOSITORY = Symbol('COOKING_JOB_REPOSITORY');

/** The admin list's filter: the jobs due on one Riyadh day, optionally of one status or kitchen. */
export type CookingJobDayFilter = Readonly<{
  date: string;
  status?: CookingJobStatus;
  kitchenId?: string;
}>;

/**
 * Cooking jobs and their items (KIT-API-2). Every write to a job first locks its row
 * (`lockForWrite`, `lockOfOrder`) inside the caller's transaction.
 */
export interface CookingJobRepository {
  create(job: NewCookingJob): Promise<CookingJob>;
  findById(id: string): Promise<CookingJob | null>;
  findOfOrder(orderId: string): Promise<CookingJob | null>;
  /** `SELECT … FOR UPDATE` on the job row, then reads it; null for none. */
  lockForWrite(id: string): Promise<CookingJob | null>;
  /** The same, by the job's order. */
  lockOfOrder(orderId: string): Promise<CookingJob | null>;
  update(id: string, changes: CookingJobChanges): Promise<CookingJob>;
  /** A day's jobs by `dueAt` then id; the cursor's `createdAt` holds the last `dueAt`. */
  listOfDay(
    filter: CookingJobDayFilter,
    page: PageRequest,
  ): Promise<Page<CookingJob>>;
  /** A kitchen's jobs due from `from` to `to` (Riyadh days, both included) that are not cancelled, by `dueAt` then id. */
  listOfKitchen(
    kitchenId: string,
    from: string,
    to: string,
  ): Promise<CookingJob[]>;
  /**
   * A kitchen's picked-up and cancelled jobs finished (picked up or cancelled) at or after
   * `since`, newest first; the cursor's `createdAt` holds the last one's finish time.
   */
  listFinished(
    kitchenId: string,
    since: Date,
    page: PageRequest,
  ): Promise<Page<CookingJob>>;
  /** The jobs that are not cancelled, by due day from `from` to `to`; days without one are left out. */
  countByDay(from: string, to: string): Promise<ReadonlyMap<string, number>>;
  /** One day's jobs by status; statuses without one are left out. */
  countByStatus(date: string): Promise<ReadonlyMap<CookingJobStatus, number>>;
  /** The `unassigned` jobs due on these days. */
  unassignedOn(dates: readonly string[]): Promise<CookingJob[]>;
}
