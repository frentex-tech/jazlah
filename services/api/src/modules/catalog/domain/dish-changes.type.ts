import type { Dish } from './dish.type';

/** The fields of a dish an admin changes; a missing one keeps its value. */
export type DishChanges = Readonly<
  Partial<Pick<Dish, 'name' | 'servesPeople' | 'cost' | 'isActive'>>
>;
