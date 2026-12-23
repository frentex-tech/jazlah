import type { CookableDishes } from '../ports/cookable-dishes.port';

/** The dishes some active kitchen cooks, as a test sets them in `cookable`. */
export class InMemoryCookableDishes implements CookableDishes {
  cookable: ReadonlySet<string> = new Set();

  cookableAmong(dishIds: readonly string[]): Promise<ReadonlySet<string>> {
    return Promise.resolve(
      new Set(dishIds.filter((id) => this.cookable.has(id))),
    );
  }
}
