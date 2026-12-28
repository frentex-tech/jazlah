import type { OccasionActorType } from '../domain/occasion-actor-type.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionLinkedAnimals } from '../domain/ports/occasion-linked-animals.port';
import type { OccasionActorNames } from '../domain/ports/occasion-actor-names.port';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';
import { loadOccasionActionContext } from './load-occasion-action-context';
import type { OccasionView } from './occasion-view.type';

/**
 * The detail of a request: its pickup point when collected, the names of its timeline's
 * actors, its linked animal (`linkedAnimals`), and once it has an order, that order's money (`orders`) and whether its balance
 * may go to cash (`operations`). A caller whose requests never have an order (create,
 * accept, change, quote, reject) passes neither; a request with an order without them is
 * a programming error.
 */
export async function loadOccasionView(
  sources: Readonly<{
    pickupPoints: OccasionPickupPoints;
    names: OccasionActorNames;
    linkedAnimals: OccasionLinkedAnimals;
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
  const [pickupPoint, actorNames, linkedAnimal, money] = await Promise.all([
    request.fulfilment === 'pickup'
      ? sources.pickupPoints.pickupPoint()
      : Promise.resolve(null),
    sources.names.namesOf({
      customers: actorsOf('customer'),
      admins: actorsOf('admin'),
    }),
    sources.linkedAnimals.findForRequest(request.id),
    orders === undefined || operations === undefined
      ? Promise.resolve(null)
      : loadOccasionActionContext({ orders, operations }, request),
  ]);
  return {
    request,
    pickupPoint,
    actorNames,
    linkedAnimal,
    order: money?.order ?? null,
    codBalance: money?.context.codBalance ?? false,
    now,
  };
}
