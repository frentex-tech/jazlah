import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import type {
  Order,
  OrderActorType,
  OrderCookingEffect,
} from '@modules/orders';
import { cookingJobOnOrder } from '../domain/cooking-job.state-machine';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';
import { CreateCookingJobUseCase } from './create-cooking-job.use-case';
import { notifyKitchen } from './notify-kitchen';

/**
 * The orders' `ORDER_COOKING_EFFECT` (contract kitchens.md §3): what an order's move does
 * to its cooking job, in the move's transaction and under the order lock, then the job's
 * lock. Confirmed: the job is made and auto-assigned (`CreateCookingJobUseCase`).
 * Preparing, picked up, delivered, cancelled: `cookingJobOnOrder`; a cancel frees the
 * kitchen's day load; the kitchen hears of a cancel, a pickup and a delivery
 * (`kitchen.job.updated`). Ready by anyone but the kitchen, on an order with a job:
 * ORDER_READY_BY_KITCHEN (D-4), which rolls the move back.
 */
@Injectable()
export class SyncCookingJobUseCase implements OrderCookingEffect {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'findOfOrder' | 'lockOfOrder' | 'update'
    >,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'free'>,
    @Inject(CreateCookingJobUseCase)
    private readonly create: Pick<CreateCookingJobUseCase, 'execute'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async apply(order: Order, actor: OrderActorType): Promise<void> {
    if (order.status === 'ready') {
      if (
        actor !== 'kitchen' &&
        (await this.jobs.findOfOrder(order.id)) !== null
      ) {
        throw new AppError(ErrorCode.ORDER_READY_BY_KITCHEN);
      }
      return;
    }
    if (order.status === 'confirmed') {
      await this.create.execute(order);
      return;
    }
    const job = await this.jobs.lockOfOrder(order.id);
    if (job === null) return;
    const changes = cookingJobOnOrder(
      job,
      order.status,
      order.history.at(-1)?.at ?? this.clock.now(),
    );
    if (changes === null) return;
    if (changes.status === 'cancelled' && job.kitchen !== null) {
      await this.kitchens.free(job.kitchen.id, job.dueDate, job.quantity);
    }
    await this.jobs.update(job.id, changes);
    if (job.kitchen !== null && order.status !== 'preparing') {
      notifyKitchen(this.realtime, job.kitchen.id, 'updated', job.id);
    }
  }
}
