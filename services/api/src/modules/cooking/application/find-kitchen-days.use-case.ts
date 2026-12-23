import { Inject, Injectable } from '@nestjs/common';
import { FEATURE_FLAG_READER } from '@common/features/feature-flag-reader.constants';
import type { FeatureFlagReader } from '@common/features/feature-flag-reader.interface';
import { CoverageService } from '@modules/coverage';
import type { CheckoutKitchens } from '@modules/checkout';
import { evaluateKitchens } from '../domain/evaluate-kitchens';
import type { GeoPoint } from '../domain/geo-point.type';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';

/**
 * The checkout's `CHECKOUT_KITCHENS` (contract kitchens.md §5.5, from #127) and the job
 * reschedule's day check: the days on which at least one kitchen is a candidate (§3.1)
 * for these dishes at the delivery point. Every day while the `kitchens` flag is off.
 * ASSUMPTION: before a delivery address is chosen (no point) the zone is not checked.
 * Reads only.
 */
@Injectable()
export class FindKitchenDaysUseCase implements CheckoutKitchens {
  constructor(
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'listOn'>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
    @Inject(FEATURE_FLAG_READER) private readonly flags: FeatureFlagReader,
  ) {}

  async daysWithKitchen(
    request: Readonly<{
      dishes: readonly Readonly<{ dishId: string; quantity: number }>[];
      point: GeoPoint | null;
      dates: readonly string[];
    }>,
  ): Promise<ReadonlySet<string>> {
    if (
      request.dishes.length === 0 ||
      !(await this.flags.isEnabled('kitchens'))
    ) {
      return new Set(request.dates);
    }
    const { point } = request;
    const zone = point === null ? null : await this.coverage.findZone(point);
    const need = {
      zoneId: zone?.id ?? null,
      point,
      dishIds: [...new Set(request.dishes.map((dish) => dish.dishId))],
      quantity: request.dishes.reduce((sum, dish) => sum + dish.quantity, 0),
    };
    const open = await Promise.all(
      request.dates.map(async (date) =>
        evaluateKitchens(await this.kitchens.listOn(date), need).some(
          (fit) =>
            fit.available ||
            (point === null &&
              fit.kitchen.status === 'active' &&
              fit.cooksDishes &&
              fit.remaining >= need.quantity),
        ),
      ),
    );
    return new Set(request.dates.filter((_, index) => open[index]));
  }
}
