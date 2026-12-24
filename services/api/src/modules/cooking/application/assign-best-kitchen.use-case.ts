import { Inject, Injectable } from '@nestjs/common';
import type { CookingKitchen } from '../domain/cooking-kitchen.type';
import { evaluateKitchens } from '../domain/evaluate-kitchens';
import type { KitchenNeed } from '../domain/kitchen-need.type';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';

/**
 * Auto-assignment (contract kitchens.md §3.1): books the job's quantity at the first
 * candidate, nearest first, whose conditional load update succeeds, inside the caller's
 * transaction; null when none does (the job stays unassigned). A full kitchen is no
 * error here, so the transaction goes on. `firstId` (a reschedule's current kitchen) is
 * tried before the others when it is available.
 */
@Injectable()
export class AssignBestKitchenUseCase {
  constructor(
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'listOn' | 'book'>,
  ) {}

  async execute(
    need: KitchenNeed,
    date: string,
    firstId: string | null = null,
  ): Promise<CookingKitchen | null> {
    const fits = evaluateKitchens(await this.kitchens.listOn(date), need);
    const first = fits.filter((fit) => fit.kitchen.id === firstId);
    const rest = fits.filter((fit) => fit.kitchen.id !== firstId);
    for (const fit of [...first, ...rest]) {
      if (
        fit.available &&
        (await this.kitchens.book(fit.kitchen.id, date, need.quantity))
      ) {
        return fit.kitchen;
      }
    }
    return null;
  }
}
