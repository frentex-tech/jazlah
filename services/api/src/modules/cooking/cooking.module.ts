import { Module } from '@nestjs/common';
import { AdminCookingJobsController } from './api/controllers/admin.controller';
import { KitchenJobsController } from './api/controllers/kitchen.controller';

/**
 * Cooking jobs (KIT-API-2, contract kitchens.md §3, §5.6–§5.8): one job per confirmed
 * cooking order, its kitchen and day load, the admin's cooking page and the kitchen board.
 * Four layers (DECISIONS.md, KIT-API-2). For now the contract skeleton: the routes answer
 * NOT_IMPLEMENTED and the order detail's `cookingJob` is null.
 */
@Module({
  controllers: [AdminCookingJobsController, KitchenJobsController],
})
export class CookingModule {}
