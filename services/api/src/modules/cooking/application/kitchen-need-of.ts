import type { CoverageService } from '@modules/coverage';
import type { CookingJob } from '../domain/cooking-job.type';
import type { KitchenNeed } from '../domain/kitchen-need.type';

/** What `job` asks of a kitchen: its address's zone (`CoverageService.findZone`) and point, its dishes and quantity. */
export async function kitchenNeedOf(
  job: Readonly<{
    order: Pick<CookingJob['order'], 'location'>;
    items: readonly Pick<CookingJob['items'][number], 'dishId'>[];
    quantity: number;
  }>,
  coverage: Pick<CoverageService, 'findZone'>,
): Promise<KitchenNeed> {
  const point = job.order.location;
  const zone = point === null ? null : await coverage.findZone(point);
  return {
    zoneId: zone?.id ?? null,
    point,
    dishIds: [...new Set(job.items.map((item) => item.dishId))],
    quantity: job.quantity,
  };
}
