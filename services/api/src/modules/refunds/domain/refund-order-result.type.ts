import type { RefundDestination } from './refund-destination.type';
import type { RefundRecord } from './refund-record.type';

/** What `RefundOrderUseCase` answers (plain values: a repeat answers the stored first result). */
export type RefundOrderResult = {
  refundId: string;
  status: RefundRecord['status'];
  amountHalalas: number;
  destination: RefundDestination;
};
