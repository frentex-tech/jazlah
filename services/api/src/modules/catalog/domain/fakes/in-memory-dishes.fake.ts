import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toPage } from '@common/pagination/to-page';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Dish } from '../dish.type';
import type { DishChanges } from '../dish-changes.type';
import type { NewDish } from '../new-dish.type';
import type { DishRepository } from '../ports/dish.repository.port';
import { fakeIds } from './fake-ids.fake';

const byName = (a: Dish, b: Dish): number =>
  a.name.ar < b.name.ar
    ? -1
    : a.name.ar > b.name.ar
      ? 1
      : a.id < b.id
        ? -1
        : a.id > b.id
          ? 1
          : 0;

/** Dishes in memory, with the unique names of the table. */
export class InMemoryDishes implements DishRepository {
  private readonly newId = fakeIds('8101');
  private clock = Date.UTC(2026, 11, 23, 8, 0, 0);
  rows: readonly Dish[] = [];
  /** The ids listWithPublicProducts answers (the public products are not modelled). */
  withPublicProducts: ReadonlySet<string> = new Set();

  create(dish: NewDish): Promise<Dish> {
    this.assertNamesFree(dish.name, null);
    const row: Dish = {
      id: this.newId(),
      name: dish.name,
      servesPeople: dish.servesPeople,
      cost: dish.cost,
      isActive: dish.isActive ?? true,
      createdAt: new Date((this.clock += 1000)),
    };
    this.rows = [...this.rows, row];
    return Promise.resolve(row);
  }

  update(id: string, changes: DishChanges): Promise<Dish | null> {
    const found = this.rows.find((row) => row.id === id);
    if (found === undefined) {
      return Promise.resolve(null);
    }
    if (changes.name !== undefined) {
      this.assertNamesFree(changes.name, id);
    }
    const updated: Dish = { ...found, ...changes };
    this.rows = this.rows.map((row) => (row.id === id ? updated : row));
    return Promise.resolve(updated);
  }

  findByIds(ids: readonly string[]): Promise<Dish[]> {
    return Promise.resolve(this.rows.filter((row) => ids.includes(row.id)));
  }

  list(
    filter: Readonly<{ isActive?: boolean }>,
    page: PageRequest,
  ): Promise<Page<Dish>> {
    const sorted = this.rows
      .filter(
        (row) =>
          filter.isActive === undefined || row.isActive === filter.isActive,
      )
      .sort(byName);
    const cursor = page.cursor;
    const at =
      cursor === null ? null : this.rows.find((row) => row.id === cursor.id);
    const after =
      cursor === null
        ? sorted
        : at === undefined || at === null
          ? []
          : sorted.filter((row) => byName(row, at) > 0);
    return Promise.resolve(toPage(after.slice(0, page.limit + 1), page.limit));
  }

  listWithPublicProducts(): Promise<Dish[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.isActive && this.withPublicProducts.has(row.id))
        .sort(byName),
    );
  }

  private assertNamesFree(name: Dish['name'], self: string | null): void {
    for (const field of ['ar', 'en'] as const) {
      if (
        this.rows.some(
          (row) =>
            row.id !== self &&
            row.name[field].toLowerCase() === name[field].toLowerCase(),
        )
      ) {
        throw new AppError(ErrorCode.DISH_NAME_TAKEN, { details: { field } });
      }
    }
  }
}
