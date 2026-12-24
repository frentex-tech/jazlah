import { Global, Module } from '@nestjs/common';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { AuditModule } from '@infra/audit/audit.module';
import { CatalogModule } from '@modules/catalog';
import { CART_KITCHENS } from '@modules/cart';
import { CHECKOUT_KITCHENS } from '@modules/checkout';
import { CoverageModule } from '@modules/coverage';
import { OccasionsModule } from '@modules/occasions';
import {
  ORDER_COOKING_EFFECT,
  ORDER_COOKING_EVENTS,
  ORDER_COOKING_JOBS,
  ORDER_KITCHEN_PICKUP,
  OrderOperationsModule,
  OrdersModule,
} from '@modules/orders';
import { SettingsModule } from '@modules/settings';
import { AdminCookingJobsController } from './api/controllers/admin.controller';
import { KitchenJobsController } from './api/controllers/kitchen.controller';
import { AdvanceKitchenJobUseCase } from './application/advance-kitchen-job.use-case';
import { AssignBestKitchenUseCase } from './application/assign-best-kitchen.use-case';
import { AssignCookingJobUseCase } from './application/assign-cooking-job.use-case';
import { CookingJobPresenter } from './application/cooking-job-presenter';
import { CountCookingJobsWithoutKitchenUseCase } from './application/count-cooking-jobs-without-kitchen.use-case';
import { CreateCookingJobUseCase } from './application/create-cooking-job.use-case';
import { FindKitchenDaysUseCase } from './application/find-kitchen-days.use-case';
import { GetAdminCookingJobUseCase } from './application/get-admin-cooking-job.use-case';
import { GetCookingJobsSummaryUseCase } from './application/get-cooking-jobs-summary.use-case';
import { GetKitchenJobUseCase } from './application/get-kitchen-job.use-case';
import { ListAdminCookingJobsUseCase } from './application/list-admin-cooking-jobs.use-case';
import { ListCookingJobCandidatesUseCase } from './application/list-cooking-job-candidates.use-case';
import { ListCookingJobRescheduleDaysUseCase } from './application/list-cooking-job-reschedule-days.use-case';
import { ListFinishedKitchenJobsUseCase } from './application/list-finished-kitchen-jobs.use-case';
import { ListJobsWithoutKitchenUseCase } from './application/list-jobs-without-kitchen.use-case';
import { ListKitchenJobsUseCase } from './application/list-kitchen-jobs.use-case';
import { MarkCookingJobMeatSentUseCase } from './application/mark-cooking-job-meat-sent.use-case';
import { MarkKitchenJobReadyUseCase } from './application/mark-kitchen-job-ready.use-case';
import { ReadKitchenPickupUseCase } from './application/read-kitchen-pickup.use-case';
import { ReadOrderCookingEventsUseCase } from './application/read-order-cooking-events.use-case';
import { ReadOrderCookingJobUseCase } from './application/read-order-cooking-job.use-case';
import { RequestKitchenJobCourierUseCase } from './application/request-kitchen-job-courier.use-case';
import { RescheduleCookingJobUseCase } from './application/reschedule-cooking-job.use-case';
import { SyncCookingJobUseCase } from './application/sync-cooking-job.use-case';
import { COOKING_JOB_REPOSITORY } from './domain/ports/cooking-job.repository.port';
import { COOKING_KITCHENS } from './domain/ports/cooking-kitchens.port';
import { PrismaCookingJobRepository } from './infrastructure/prisma-cooking-job.repository';
import { PrismaCookingKitchens } from './infrastructure/prisma-cooking-kitchens';

/**
 * Cooking jobs (KIT-API-2, contract kitchens.md §3, §5.5–§5.8): one job per confirmed
 * cooking order, its kitchen and day load, the admin's cooking page and the kitchen board,
 * behind the `kitchens` flag. Four layers (DECISIONS.md, KIT-API-2). Global only to bind
 * the ports of modules it imports, without a circular import: the orders'
 * ORDER_COOKING_EFFECT (job on confirmation, cancel), ORDER_COOKING_JOBS (the order
 * detail's `cookingJob`), ORDER_COOKING_EVENTS (timeline), ORDER_KITCHEN_PICKUP (the
 * shipment's pickup point, read by delivery), checkout's CHECKOUT_KITCHENS (§5.5 days)
 * and the cart's CART_KITCHENS (the chosen day, QA K-3).
 */
@Global()
@Module({
  imports: [
    AuditModule,
    CatalogModule,
    CoverageModule,
    OccasionsModule,
    OrdersModule,
    OrderOperationsModule,
    SettingsModule,
  ],
  controllers: [AdminCookingJobsController, KitchenJobsController],
  providers: [
    AdvanceKitchenJobUseCase,
    AssignBestKitchenUseCase,
    AssignCookingJobUseCase,
    CookingJobPresenter,
    CountCookingJobsWithoutKitchenUseCase,
    CreateCookingJobUseCase,
    FindKitchenDaysUseCase,
    GetAdminCookingJobUseCase,
    GetCookingJobsSummaryUseCase,
    GetKitchenJobUseCase,
    ListAdminCookingJobsUseCase,
    ListCookingJobCandidatesUseCase,
    ListCookingJobRescheduleDaysUseCase,
    ListFinishedKitchenJobsUseCase,
    ListJobsWithoutKitchenUseCase,
    ListKitchenJobsUseCase,
    MarkCookingJobMeatSentUseCase,
    MarkKitchenJobReadyUseCase,
    ReadKitchenPickupUseCase,
    ReadOrderCookingEventsUseCase,
    ReadOrderCookingJobUseCase,
    RequestKitchenJobCourierUseCase,
    RescheduleCookingJobUseCase,
    SyncCookingJobUseCase,
    PrismaCookingJobRepository,
    PrismaCookingKitchens,
    {
      provide: COOKING_JOB_REPOSITORY,
      useExisting: PrismaCookingJobRepository,
    },
    { provide: COOKING_KITCHENS, useExisting: PrismaCookingKitchens },
    { provide: ORDER_COOKING_EFFECT, useExisting: SyncCookingJobUseCase },
    { provide: ORDER_COOKING_JOBS, useExisting: ReadOrderCookingJobUseCase },
    {
      provide: ORDER_COOKING_EVENTS,
      useExisting: ReadOrderCookingEventsUseCase,
    },
    { provide: ORDER_KITCHEN_PICKUP, useExisting: ReadKitchenPickupUseCase },
    { provide: CHECKOUT_KITCHENS, useExisting: FindKitchenDaysUseCase },
    { provide: CART_KITCHENS, useExisting: FindKitchenDaysUseCase },
    { provide: CLOCK, useClass: SystemClock },
  ],
  exports: [
    ORDER_COOKING_EFFECT,
    ORDER_COOKING_JOBS,
    ORDER_COOKING_EVENTS,
    ORDER_KITCHEN_PICKUP,
    CHECKOUT_KITCHENS,
    CART_KITCHENS,
    CountCookingJobsWithoutKitchenUseCase,
  ],
})
export class CookingModule {}
