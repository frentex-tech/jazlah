import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import type { OccasionPaymentState } from './occasion-payment-state.type';
import type { OccasionRequest } from './occasion-request.type';

/**
 * The money a request's order holds, for the detail and the admin row. While there is no
 * order (all of #121) nothing is paid, refunded, due or overdue. A request with an order is
 * INTERNAL_ERROR: its payments are #122's, which replaces this function.
 */
export function occasionPaymentState(
  request: Pick<OccasionRequest, 'orderId'>,
): OccasionPaymentState {
  if (request.orderId !== null) {
    throw new AppError(ErrorCode.INTERNAL_ERROR, {
      cause: new Error(
        'Occasion payments are not built yet (#122): request has an order',
      ),
    });
  }
  return {
    partRefunded: Money.zero(),
    partMethod: null,
    partPaidAt: null,
    partOpensAt: null,
    balanceOpensAt: null,
    balanceDueAt: null,
    balanceMethod: null,
    refunds: [],
    orderNumber: null,
    balanceOverdue: false,
  };
}
