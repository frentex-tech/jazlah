import type { LocalizedText } from '@common/i18n/localized-text.type';

type NamedRef = Readonly<{ id: string; name: LocalizedText }>;
type Courier = Readonly<{ name: string; phone: string }>;

/**
 * A cooking job as admins and the store read it (contract kitchens.md §5.7), the shape of
 * `AdminCookingJobResponseDto`, which the cooking module owns; statuses as plain strings
 * here, since the orders module cannot import that module (it imports this one).
 */
export type OrderCookingJobDetail = Readonly<{
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  items: readonly Readonly<{
    dish: NamedRef;
    quantity: number;
    servings: number;
    notes: string | null;
  }>[];
  quantity: number;
  servings: number;
  kitchen: NamedRef | null;
  zone: NamedRef | null;
  dueAt: Date;
  assignBy: Date;
  assignedBy: string | null;
  customerNotes: string | null;
  occasionTypeName: LocalizedText | null;
  vendorName: LocalizedText;
  meatCourier: Courier | null;
  timestamps: Readonly<{
    assignedAt: Date | null;
    meatPreparingAt: Date | null;
    meatSentAt: Date | null;
    meatReceivedAt: Date | null;
    cookingAt: Date | null;
    readyAt: Date | null;
    pickedUpAt: Date | null;
    deliveredAt: Date | null;
    cancelledAt: Date | null;
  }>;
  lateMinutes: number | null;
}>;
