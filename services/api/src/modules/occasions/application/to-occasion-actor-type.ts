import type { OccasionActorType } from '../domain/occasion-actor-type.type';

/** The request's actor for an order's actor: a vendor is the platform's staff, so `admin` (`OccasionCancelledBy` has no vendor). */
export function toOccasionActorType(type: string): OccasionActorType {
  if (type === 'customer') return 'customer';
  if (type === 'system') return 'system';
  return 'admin';
}
