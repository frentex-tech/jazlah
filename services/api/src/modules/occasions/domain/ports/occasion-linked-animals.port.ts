import type { OccasionLinkedAnimal } from '../occasion-linked-animal.type';

export const OCCASION_LINKED_ANIMALS = Symbol('OCCASION_LINKED_ANIMALS');

/**
 * The reserved animal linked to a request (animals.md §4.4). Declared here and provided by
 * the visits module (global), which owns the animals, as `OCCASION_PAYMENT_STATUS` is:
 * visits imports this module, so this module never imports visits.
 */
export interface OccasionLinkedAnimals {
  /** The animal linked to the request (also once slaughtered); null for none or one released. */
  findForRequest(requestId: string): Promise<OccasionLinkedAnimal | null>;
}
