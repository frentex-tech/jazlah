import type { ReservedAnimal } from '../domain/reserved-animal.type';
import type { VisitBookingView } from './visit-booking-view.type';

/** A booking's detail: its view plus the animals registered from it, oldest first, cancelled ones included (animals.md §4.5). */
export type VisitBookingDetailView = VisitBookingView &
  Readonly<{ animals: readonly ReservedAnimal[] }>;
