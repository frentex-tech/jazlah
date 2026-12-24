import type { OccasionOrderPayment } from '../domain/occasion-order-payment.type';
import type { OccasionPaymentNextAction } from '../domain/occasion-payment-next-action.type';
import type { OccasionView } from './occasion-view.type';

/** What `pay` answers: the request as it is now, and its payment with the provider's page while it can be paid. */
export type OccasionPaymentView = Readonly<{
  occasion: OccasionView;
  payment: OccasionOrderPayment;
  nextAction: OccasionPaymentNextAction | null;
}>;
