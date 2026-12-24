import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CookingAssignedBy } from './cooking-assigned-by.type';
import type { CookingJobItem } from './cooking-job-item.type';
import type { CookingJobStatus } from './cooking-job-status.type';
import type { CookingJobTimestamps } from './cooking-job-timestamps.type';
import type { CookingOrderType } from './cooking-order-type.type';
import type { GeoPoint } from './geo-point.type';

/**
 * A cooking job (KIT-API-2, contract kitchens.md §2.2, §3): one per confirmed order with a
 * cooked line (D-1), its kitchen, its day and its steps; with what its screens show of the
 * order (as placed) and of the kitchen. Moves only through `cooking-job.state-machine.ts`.
 */
export type CookingJob = Readonly<{
  id: string;
  orderId: string;
  order: Readonly<{
    number: string;
    /** The order's status now: an assignment to an order already preparing starts at `meat_preparing`. */
    status: string;
    orderType: CookingOrderType;
    /** The customer's note on the order; null for none. */
    notes: string | null;
    vendorName: LocalizedText;
    /** The delivery address's point; null without an address. */
    location: GeoPoint | null;
    /** When the order first moved to `preparing`; null before. */
    preparingAt: Date | null;
  }>;
  /** Null while unassigned; kept once cancelled. */
  kitchen: Readonly<{ id: string; name: LocalizedText }> | null;
  status: CookingJobStatus;
  assignedBy: CookingAssignedBy | null;
  /** The order's fulfilment day at its delivery window start, Riyadh time. */
  dueAt: Date;
  /** The Riyadh day of `dueAt` (`yyyy-MM-dd`): the day whose kitchen load it books. */
  dueDate: string;
  /** The sum of the item quantities: the capacity units it books. */
  quantity: number;
  /** Jazlah's driver taking the meat (D-3); null before meat-sent. */
  meatCourier: Readonly<{ name: string; phone: string }> | null;
  timestamps: CookingJobTimestamps;
  items: readonly CookingJobItem[];
}>;
