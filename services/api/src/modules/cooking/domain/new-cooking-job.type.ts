import type { CookingAssignedBy } from './cooking-assigned-by.type';
import type { CookingJobItem } from './cooking-job-item.type';
import type { CookingJobStatus } from './cooking-job-status.type';

/** A cooking job to save when its order is confirmed: `assigned` with its kitchen, or `unassigned`. */
export type NewCookingJob = Readonly<{
  orderId: string;
  kitchenId: string | null;
  status: Extract<CookingJobStatus, 'assigned' | 'unassigned'>;
  assignedBy: CookingAssignedBy | null;
  assignedAt: Date | null;
  dueAt: Date;
  dueDate: string;
  quantity: number;
  items: readonly CookingJobItem[];
}>;
