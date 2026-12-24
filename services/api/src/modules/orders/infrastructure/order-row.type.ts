import type {
  Order as OrderRow,
  OrderItem as OrderItemRow,
  OrderStatusHistory as OrderStatusHistoryRow,
} from '@infra/database/generated/prisma/client';

/** An `orders` row with its first lines' name and image and its line count, for a list row. */
export type OrderSummaryRow = OrderRow & {
  items: Pick<OrderItemRow, 'imageUrl' | 'snapshot'>[];
  _count: { items: number };
  cookingJob: { id: string } | null;
};

/** An `orders` row with its lines (in order) and its history (oldest first). */
export type OrderWithDetailsRow = OrderRow & {
  items: OrderItemRow[];
  history: OrderStatusHistoryRow[];
};

/** A list row with the moves of its history, for the CSV export (what was paid, QA R-M-1). */
export type OrderExportQueryRow = OrderSummaryRow & {
  history: Pick<OrderStatusHistoryRow, 'fromStatus' | 'toStatus'>[];
};
