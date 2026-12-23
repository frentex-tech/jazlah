import type { KitchenDirectory } from '@common/auth/kitchen-directory.interface';
import type { KitchenSummary } from '@common/auth/kitchen-summary.type';

/** The kitchens for the auth use case tests: only those added here exist. */
export class InMemoryKitchenDirectory implements KitchenDirectory {
  readonly kitchens = new Map<string, KitchenSummary>();

  add(kitchen: KitchenSummary): void {
    this.kitchens.set(kitchen.id, kitchen);
  }

  kitchenOf(kitchenId: string): Promise<KitchenSummary | null> {
    return Promise.resolve(this.kitchens.get(kitchenId) ?? null);
  }
}
