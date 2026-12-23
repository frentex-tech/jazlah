import type { OccasionActorType } from '../domain/occasion-actor-type.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionActorNames } from '../domain/ports/occasion-actor-names.port';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';
import type { OccasionView } from './occasion-view.type';

/** The detail of a request: its pickup point when collected, and the names of its timeline's actors. */
export async function loadOccasionView(
  sources: Readonly<{
    pickupPoints: OccasionPickupPoints;
    names: OccasionActorNames;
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
  const [pickupPoint, actorNames] = await Promise.all([
    request.fulfilment === 'pickup'
      ? sources.pickupPoints.pickupPoint()
      : Promise.resolve(null),
    sources.names.namesOf({
      customers: actorsOf('customer'),
      admins: actorsOf('admin'),
    }),
  ]);
  return { request, pickupPoint, actorNames, now };
}
