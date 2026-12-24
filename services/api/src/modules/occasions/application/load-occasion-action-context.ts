import { isCodBalanceAllowed } from '../domain/is-cod-balance-allowed';
import { isOccasionOrderCancellable } from '../domain/is-occasion-order-cancellable';
import type { OccasionActionContext } from '../domain/occasion-action-context.type';
import type { OccasionOrderState } from '../domain/occasion-order-state.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';

/**
 * A request's order (with its payments and refunds; null before the first payment) and
 * the context its `allowedActions` are judged in: the order still cancellable, and the
 * balance allowed in cash now (`isCodBalanceAllowed`, read only for `deposit_paid`). The
 * detail and the list both take it from here, so the list's `nextAction` is the detail's
 * first allowed action.
 */
export async function loadOccasionActionContext(
  sources: Readonly<{
    orders: Pick<OccasionOrders, 'stateOf'>;
    operations: OccasionOperationsSource;
  }>,
  request: OccasionRequest,
): Promise<
  Readonly<{ order: OccasionOrderState | null; context: OccasionActionContext }>
> {
  const [order, ops] = await Promise.all([
    request.orderId === null
      ? Promise.resolve(null)
      : sources.orders.stateOf(request.orderId),
    request.status === 'deposit_paid'
      ? sources.operations.current()
      : Promise.resolve(null),
  ]);
  const codBalance =
    ops !== null &&
    request.quoted !== null &&
    request.depositPct !== null &&
    isCodBalanceAllowed(
      ops,
      splitOccasionDeposit(request.quoted, request.depositPct).balance,
    );
  return {
    order,
    context: {
      orderCancellable: isOccasionOrderCancellable(order),
      codBalance,
    },
  };
}
