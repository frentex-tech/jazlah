export const OCCASION_ANIMAL_RELEASE = Symbol('OCCASION_ANIMAL_RELEASE');

/**
 * Gives a request's linked animal back (animals.md C10): the request was cancelled
 * (paid or not) or expired, so its animal goes back to `deposit_paid` with its deposit
 * and credit. Declared here and provided by the visits module (global), as
 * `OCCASION_LINKED_ANIMALS` is. Called inside the transaction that ended the request,
 * after the request's lock; idempotent (a request with no linked animal, or one already
 * released or slaughtered, changes nothing). `orderId` is the request's order when its
 * cancel ended the request: an order already slaughtered keeps the animal `slaughtered`.
 */
export interface OccasionAnimalRelease {
  release(requestId: string, orderId?: string): Promise<void>;
}
