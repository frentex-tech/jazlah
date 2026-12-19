import type { RefundRecord } from './refund-record.type';

export type NewRefund = Omit<RefundRecord, 'id' | 'createdAt'>;
