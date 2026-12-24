import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CookingAssignedBy } from '../domain/cooking-assigned-by.type';
import type { CookingJobStatus } from '../domain/cooking-job-status.type';
import type { CookingJobTimestamps } from '../domain/cooking-job-timestamps.type';
import type { CookingOrderType } from '../domain/cooking-order-type.type';
import type { CookingJobItemView } from './cooking-job-item-view.type';

type NamedRef = Readonly<{ id: string; name: LocalizedText }>;

/** A cooking job as admins (and the order detail of admins and the store) read it (contract kitchens.md §5.7). */
export type AdminCookingJobView = Readonly<{
  id: string;
  orderId: string;
  orderNumber: string;
  orderType: CookingOrderType;
  status: CookingJobStatus;
  items: readonly CookingJobItemView[];
  quantity: number;
  servings: number;
  kitchen: NamedRef | null;
  zone: NamedRef | null;
  dueAt: Date;
  assignBy: Date;
  assignedBy: CookingAssignedBy | null;
  customerNotes: string | null;
  occasionTypeName: LocalizedText | null;
  vendorName: LocalizedText;
  meatCourier: Readonly<{ name: string; phone: string }> | null;
  timestamps: CookingJobTimestamps;
  lateMinutes: number | null;
}>;
