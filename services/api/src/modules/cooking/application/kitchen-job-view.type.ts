import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { CookingJobStatus } from '../domain/cooking-job-status.type';
import type { CookingJobTimestamps } from '../domain/cooking-job-timestamps.type';
import type { KitchenBoardColumn } from '../domain/kitchen-board-column.type';
import type { CookingJobItemView } from './cooking-job-item-view.type';

type Courier = Readonly<{ name: string; phone: string }>;

/** A cooking job as its kitchen reads it (contract kitchens.md §5.8): never the customer's name, phone or address. */
export type KitchenJobView = Readonly<{
  id: string;
  orderNumber: string;
  status: CookingJobStatus;
  boardColumn: KitchenBoardColumn | null;
  items: readonly CookingJobItemView[];
  quantity: number;
  servings: number;
  dueAt: Date;
  customerNotes: string | null;
  vendorName: LocalizedText;
  occasionTypeName: LocalizedText | null;
  meatCourier: Courier | null;
  courier: Courier | null;
  timestamps: CookingJobTimestamps;
  lateMinutes: number | null;
}>;
