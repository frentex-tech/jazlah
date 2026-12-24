import type { CookingKitchen } from '../cooking-kitchen.type';

export const COOKING_KITCHENS = Symbol('COOKING_KITCHENS');

/**
 * The kitchens as cooking jobs weigh them, and their day loads (`kitchen_day_loads`,
 * written only here, contract kitchens.md §2.2): booking is one conditional update, so two
 * parallel bookings cannot oversell. Call the writes inside the job's transaction.
 */
export interface CookingKitchens {
  /** Every kitchen (active or paused) with its load on `date`, by id. */
  listOn(date: string): Promise<CookingKitchen[]>;
  /** One kitchen with its load on `date`; null for none. */
  findOn(id: string, date: string): Promise<CookingKitchen | null>;
  /** Books `quantity` on the kitchen's day if it stays within its daily capacity; false when full. */
  book(kitchenId: string, date: string, quantity: number): Promise<boolean>;
  /** Books `quantity` whatever the capacity (a job whose meat is already at the kitchen moves day). */
  bookOverCapacity(
    kitchenId: string,
    date: string,
    quantity: number,
  ): Promise<void>;
  /** Gives back what `book` took. */
  free(kitchenId: string, date: string, quantity: number): Promise<void>;
}
