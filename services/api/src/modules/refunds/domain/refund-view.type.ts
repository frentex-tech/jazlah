import type { RefundRecord } from './refund-record.type';

/** A refund as the order detail shows it: `overdue` when still pending after a day (`isRefundOverdue`). */
export type RefundView = RefundRecord & Readonly<{ overdue: boolean }>;
