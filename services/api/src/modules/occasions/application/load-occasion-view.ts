import { isCodBalanceAllowed } from '../domain/is-cod-balance-allowed';
import type { OccasionActorType } from '../domain/occasion-actor-type.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionActorNames } from '../domain/ports/occasion-actor-names.port';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';
import { splitOccasionDeposit } from '../domain/split-occasion-deposit';
import type { OccasionView } from './occasion-view.type';

/**
 * The detail of a request: its pickup point when collected, the names of its timeline's
 * actors, and once it has an order, that order's money (`orders`) and whether its balance
 * may go to cash (`operations`). A caller whose requests never have an order (create,
 * accept, change, quote, reject) passes neither; a request with an order without them is
 * a programming error.
 */
export async function loadOccasionView(
  sources: Readonly<{
    pickupPoints: OccasionPickupPoints;
    names: OccasionActorNames;
    orders?: OccasionOrders;
    operations?: OccasionOperationsSource;
  }>,
  request: OccasionRequest,
  now: Date,
): Promise<OccasionView> {
  const actorsOf = (type: OccasionActorType): string[] => [
    ...new Set(
      request.events.flatMap((event) =>
        event.actorType === type && event.actorId !== null
          ? [event.actorId]
          : [],
      ),
    ),
  ];
  const { orders, operations } = sources;
  if (
    request.orderId !== null &&
    (orders === undefined || operations === undefined)
  )
    throw new RangeError('A request with an order needs its order sources');
  const [pickupPoint, actorNames, order, ops] = await Promise.all([
    request.fulfilment === 'pickup'
      ? sources.pickupPoints.pickupPoint()
      : Promise.resolve(null),
    sources.names.namesOf({
      customers: actorsOf('customer'),
      admins: actorsOf('admin'),
    }),
    request.orderId === null || orders === undefined
      ? Promise.resolve(null)
      : orders.stateOf(request.orderId),
    request.status === 'deposit_paid' && operations !== undefined
      ? operations.current()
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
  return { request, pickupPoint, actorNames, order, codBalance, now };
}
