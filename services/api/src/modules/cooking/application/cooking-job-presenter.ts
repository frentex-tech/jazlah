import { Inject, Injectable, Optional } from '@nestjs/common';
import { CoverageService } from '@modules/coverage';
import { ORDER_COURIER_READER, type OrderCourierReader } from '@modules/orders';
import { OperationsSettingsService } from '@modules/settings';
import { KITCHEN_BOARD_COLUMN_OF } from '../domain/cooking-job-board.constants';
import type { CookingJob } from '../domain/cooking-job.type';
import { lateMinutesOf } from '../domain/late-minutes-of';
import type { AdminCookingJobView } from './admin-cooking-job-view.type';
import type { CookingJobItemView } from './cooking-job-item-view.type';
import type { KitchenJobView } from './kitchen-job-view.type';

const MINUTE_MS = 60_000;

/**
 * What the admin and the kitchen read of cooking jobs (contract kitchens.md §5.7, §5.8):
 * the admin's adds the delivery zone (`CoverageService.findZone`, cached) and `assignBy`
 * (`dueAt` less `cookingAssignLeadMinutes`); the kitchen's adds its board column and,
 * once the food is ready, the customer shipment's courier (`ORDER_COURIER_READER`).
 * ASSUMPTION: `occasionTypeName` is null: the occasions module has no port for an
 * order's occasion type yet (§5.7 names one from #121).
 */
@Injectable()
export class CookingJobPresenter {
  constructor(
    @Inject(OperationsSettingsService)
    private readonly settings: Readonly<{
      current(): Promise<Readonly<{ cookingAssignLeadMinutes: number }>>;
    }>,
    @Inject(CoverageService)
    private readonly coverage: Pick<CoverageService, 'findZone'>,
    @Optional()
    @Inject(ORDER_COURIER_READER)
    private readonly couriers?: OrderCourierReader,
  ) {}

  async admin(jobs: readonly CookingJob[]): Promise<AdminCookingJobView[]> {
    if (jobs.length === 0) return [];
    const [{ cookingAssignLeadMinutes }, zones] = await Promise.all([
      this.settings.current(),
      Promise.all(
        jobs.map((job) =>
          job.order.location === null
            ? Promise.resolve(null)
            : this.coverage.findZone(job.order.location),
        ),
      ),
    ]);
    return jobs.map((job, index) => {
      const zone = zones[index] ?? null;
      return {
        id: job.id,
        orderId: job.orderId,
        orderNumber: job.order.number,
        status: job.status,
        items: job.items.map(toItemView),
        quantity: job.quantity,
        servings: servingsOf(job),
        kitchen: job.kitchen,
        zone: zone === null ? null : { id: zone.id, name: zone.name },
        dueAt: job.dueAt,
        assignBy: new Date(
          job.dueAt.getTime() - cookingAssignLeadMinutes * MINUTE_MS,
        ),
        assignedBy: job.assignedBy,
        customerNotes: job.order.notes,
        occasionTypeName: null,
        vendorName: job.order.vendorName,
        meatCourier: job.meatCourier,
        timestamps: job.timestamps,
        lateMinutes: lateMinutesOf(job),
      };
    });
  }

  async kitchen(jobs: readonly CookingJob[]): Promise<KitchenJobView[]> {
    const couriers = await Promise.all(
      jobs.map((job) =>
        // The customer shipment exists from `ready` on.
        job.status === 'ready' || job.status === 'picked_up'
          ? (this.couriers?.courierOf(job.orderId) ?? Promise.resolve(null))
          : Promise.resolve(null),
      ),
    );
    return jobs.map((job, index) => ({
      id: job.id,
      orderNumber: job.order.number,
      status: job.status,
      boardColumn: KITCHEN_BOARD_COLUMN_OF[job.status],
      items: job.items.map(toItemView),
      quantity: job.quantity,
      servings: servingsOf(job),
      dueAt: job.dueAt,
      customerNotes: job.order.notes,
      vendorName: job.order.vendorName,
      occasionTypeName: null,
      meatCourier: job.meatCourier,
      courier: couriers[index] ?? null,
      timestamps: job.timestamps,
      lateMinutes: lateMinutesOf(job),
    }));
  }
}

function toItemView(item: CookingJob['items'][number]): CookingJobItemView {
  return {
    dish: { id: item.dishId, name: item.dishName },
    quantity: item.quantity,
    servings: item.servings,
    notes: item.notes,
  };
}

function servingsOf(job: CookingJob): number {
  return job.items.reduce((sum, item) => sum + item.servings, 0);
}
