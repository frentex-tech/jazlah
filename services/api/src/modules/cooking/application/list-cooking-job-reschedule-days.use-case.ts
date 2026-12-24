import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { ListRescheduleDaysUseCase } from '@modules/orders';
import type { CheckoutDay } from '@modules/scheduling';
import { assertCookingJobAction } from '../domain/cooking-job.state-machine';
import { MEAT_AT_KITCHEN_STATUSES } from '../domain/meat-at-kitchen-statuses.constants';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { cookingRescheduleRequestOf } from './cooking-reschedule-request-of';
import { FindKitchenDaysUseCase } from './find-kitchen-days.use-case';

/**
 * The days a cooking job and its order may move to (contract kitchens.md §5.7), by the
 * checks `RescheduleCookingJobUseCase` makes: the order's days for the same request
 * (`cookingRescheduleRequestOf`, an Adha order's with its `slots`), and before the meat is
 * sent an open day with no fitting kitchen is FULL (that move is DAY_FULL). NOT_FOUND for
 * an unknown job; COOKING_JOB_TRANSITION_NOT_ALLOWED (`action` `reschedule`) as the move.
 * Reads only.
 */
@Injectable()
export class ListCookingJobRescheduleDaysUseCase {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findById'>,
    @Inject(ListRescheduleDaysUseCase)
    private readonly orderDays: Pick<ListRescheduleDaysUseCase, 'execute'>,
    @Inject(FindKitchenDaysUseCase)
    private readonly kitchenDays: Pick<
      FindKitchenDaysUseCase,
      'daysWithKitchen'
    >,
  ) {}

  async execute(id: string): Promise<CheckoutDay[]> {
    const job = await this.jobs.findById(id);
    if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
    assertCookingJobAction(job.status, 'reschedule');
    const days = await this.orderDays.execute(job.orderId, (order) =>
      cookingRescheduleRequestOf(order, job.items),
    );
    if (MEAT_AT_KITCHEN_STATUSES.includes(job.status)) return days;
    const open = await this.kitchenDays.daysWithKitchen({
      dishes: job.items,
      point: job.order.location,
      dates: days.filter((day) => day.isAvailable).map((day) => day.date),
    });
    // Its own day keeps its kitchen and load (an Adha slot move), as the reschedule does.
    const ownDay = job.kitchen === null ? null : job.dueDate;
    return days.map((day) =>
      !day.isAvailable || open.has(day.date) || day.date === ownDay
        ? day
        : { ...day, isAvailable: false, reason: 'FULL' },
    );
  }
}
