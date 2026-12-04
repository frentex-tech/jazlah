import { DomainEvent } from '@common/events/domain-event';
/** The refund is durably refunded, not merely requested from the provider. */
export class RefundCompletedEvent extends DomainEvent<'payments.refund.completed'> {
  static readonly eventName = 'payments.refund.completed';
  constructor(
    readonly paymentId: string,
    readonly orderId: string,
    readonly userId: string,
  ) {
    super();
  }
}
