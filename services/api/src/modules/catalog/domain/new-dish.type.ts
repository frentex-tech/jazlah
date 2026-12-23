import type { Dish } from './dish.type';

/** A dish to add; active unless said otherwise. */
export type NewDish = Readonly<
  Pick<Dish, 'name' | 'servesPeople' | 'cost'> & { isActive?: boolean }
>;
