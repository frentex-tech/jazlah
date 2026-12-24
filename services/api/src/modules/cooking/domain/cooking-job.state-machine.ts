import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { CookingJob } from './cooking-job.type';
import type { CookingJobAction } from './cooking-job-action.type';
import type { CookingJobChanges } from './cooking-job-changes.type';
import type { CookingJobStatus } from './cooking-job-status.type';

/**
 * What admins and kitchens may ask of a cooking job (contract kitchens.md §3): from which
 * statuses, and where it goes (`null`: `assign` and `reschedule` decide, by
 * `cookingJobOnAssign`: never back to `unassigned`). The order's own moves are `cookingJobOnOrder`.
 */
export const COOKING_JOB_TRANSITIONS: Readonly<
  Record<
    CookingJobAction,
    Readonly<{ from: readonly CookingJobStatus[]; to: CookingJobStatus | null }>
  >
> = {
  assign: { from: ['unassigned', 'assigned', 'meat_preparing'], to: null },
  'meat-sent': { from: ['meat_preparing'], to: 'meat_sent' },
  // Keeps the status; an `unassigned` job given a kitchen on its new day moves as `assign` (§3, D10).
  reschedule: {
    from: [
      'unassigned',
      'assigned',
      'meat_preparing',
      'meat_sent',
      'received',
      'cooking',
    ],
    to: null,
  },
  received: { from: ['meat_sent'], to: 'received' },
  cooking: { from: ['received'], to: 'cooking' },
  start: { from: ['meat_sent'], to: 'cooking' },
  ready: { from: ['cooking'], to: 'ready' },
  'request-courier': { from: ['ready'], to: 'ready' },
};

/** COOKING_JOB_TRANSITION_NOT_ALLOWED (`details: {status, action}`) unless `action` may start from `status`. */
export function assertCookingJobAction(
  status: CookingJobStatus,
  action: CookingJobAction,
): void {
  if (!COOKING_JOB_TRANSITIONS[action].from.includes(status)) {
    throw new AppError(ErrorCode.COOKING_JOB_TRANSITION_NOT_ALLOWED, {
      details: { status, action },
    });
  }
}

/**
 * Where a kitchen's step moves the job, or null when the job is already there: a replay,
 * answered with the job unchanged (§3). Otherwise as `assertCookingJobAction`.
 */
export function kitchenStepTarget(
  status: CookingJobStatus,
  action: Extract<CookingJobAction, 'received' | 'cooking' | 'start' | 'ready'>,
): CookingJobStatus | null {
  const { to } = COOKING_JOB_TRANSITIONS[action];
  if (to === status) {
    return null;
  }
  assertCookingJobAction(status, action);
  return to;
}

/**
 * The status a job given a kitchen at `at` takes (§3): `unassigned` → `assigned`, or
 * `meat_preparing` (stamped once, at the order's move to preparing when known, else `at`:
 * manager, QA KIT-2) when its order is already preparing; any other keeps its own.
 */
export function cookingJobOnAssign(
  job: Pick<CookingJob, 'status' | 'order' | 'timestamps'>,
  at: Date,
): CookingJobChanges {
  const status: CookingJobStatus =
    job.status !== 'unassigned'
      ? job.status
      : job.order.status === 'preparing'
        ? 'meat_preparing'
        : 'assigned';
  return {
    status,
    ...(status === 'meat_preparing' && job.timestamps.meatPreparingAt === null
      ? { meatPreparingAt: job.order.preparingAt ?? at }
      : {}),
  };
}

/**
 * What the order's move to `orderStatus` at `at` does to its job (§3): `preparing` starts
 * the meat of an assigned job, `picked_up` and `delivered` stamp a ready one, and a cancel
 * cancels any job not yet picked up (its load is freed by the caller). Null: nothing.
 */
export function cookingJobOnOrder(
  job: Pick<CookingJob, 'status'>,
  orderStatus: string,
  at: Date,
): CookingJobChanges | null {
  switch (orderStatus) {
    case 'preparing':
      return job.status === 'assigned'
        ? { status: 'meat_preparing', meatPreparingAt: at }
        : null;
    case 'picked_up':
      return job.status === 'ready'
        ? { status: 'picked_up', pickedUpAt: at }
        : null;
    case 'delivered':
      return job.status === 'picked_up' ? { deliveredAt: at } : null;
    case 'cancelled':
      return job.status === 'picked_up' || job.status === 'cancelled'
        ? null
        : { status: 'cancelled', cancelledAt: at };
    default:
      return null;
  }
}
