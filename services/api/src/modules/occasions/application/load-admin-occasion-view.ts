import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionLinkedAnimals } from '../domain/ports/occasion-linked-animals.port';
import type { OccasionActorNames } from '../domain/ports/occasion-actor-names.port';
import type { OccasionCustomers } from '../domain/ports/occasion-customers.port';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';
import type { OccasionOrders } from '../domain/ports/occasion-orders.port';
import type { OccasionPickupPoints } from '../domain/ports/occasion-pickup-points.port';
import type { AdminOccasionView } from './admin-occasion-view.type';
import { loadOccasionView } from './load-occasion-view';

/** The admin detail of a request (`loadOccasionView`) with its customer's name and mobile. */
export async function loadAdminOccasionView(
  sources: Readonly<{
    pickupPoints: OccasionPickupPoints;
    names: OccasionActorNames;
    linkedAnimals: OccasionLinkedAnimals;
    customers: Pick<OccasionCustomers, 'contactsOf'>;
    orders?: OccasionOrders;
    operations?: OccasionOperationsSource;
  }>,
  request: OccasionRequest,
  now: Date,
): Promise<AdminOccasionView> {
  const [view, contacts] = await Promise.all([
    loadOccasionView(sources, request, now),
    sources.customers.contactsOf([request.userId]),
  ]);
  return {
    ...view,
    customer: contacts.get(request.userId) ?? {
      id: request.userId,
      name: null,
      phone: null,
    },
  };
}
