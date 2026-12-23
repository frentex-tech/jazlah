import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Dish } from '../dish.type';
import type { DishChanges } from '../dish-changes.type';
import type { NewDish } from '../new-dish.type';

/** Injection token of the DishRepository. */
export const DISH_REPOSITORY = Symbol('DISH_REPOSITORY');

/**
 * Where dishes are kept (KIT-API-1). A name already used (Arabic or English, letter case
 * ignored) is DISH_NAME_TAKEN with `details.field` `ar` or `en`.
 */
export interface DishRepository {
  create(dish: NewDish): Promise<Dish>;

  /** Applies the changes; null when there is no such dish. */
  update(id: string, changes: DishChanges): Promise<Dish | null>;

  /** The dishes with these ids, active or not; unknown ids are left out. */
  findByIds(ids: readonly string[]): Promise<Dish[]>;

  /**
   * By Arabic name, then id, optionally only active or only inactive dishes. The cursor
   * is read with its dish's name as stored now; a cursor of no dish ends the list.
   */
  list(
    filter: Readonly<{ isActive?: boolean }>,
    page: PageRequest,
  ): Promise<Page<Dish>>;

  /**
   * The active dishes that at least one public, available `cooked` product is (published,
   * of an active vendor, in an active category), by Arabic name then id.
   */
  listWithPublicProducts(): Promise<Dish[]>;
}
