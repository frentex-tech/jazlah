import type { CookingAssignedBy } from './cooking-assigned-by.type';
import type { CookingJobStatus } from './cooking-job-status.type';
import type { CookingJobTimestamps } from './cooking-job-timestamps.type';

/** What one write changes on a cooking job; a field left out keeps its value. */
export type CookingJobChanges = Readonly<
  Partial<
    CookingJobTimestamps & {
      status: CookingJobStatus;
      kitchenId: string | null;
      assignedBy: CookingAssignedBy | null;
      dueAt: Date;
      dueDate: string;
      meatCourier: Readonly<{ name: string; phone: string }> | null;
    }
  >
>;
