import type { Dish } from '../domain/dish.type';

/** A dish as admins read it: with how many kitchens cook it. */
export type DishView = Readonly<{ dish: Dish; kitchensCount: number }>;
