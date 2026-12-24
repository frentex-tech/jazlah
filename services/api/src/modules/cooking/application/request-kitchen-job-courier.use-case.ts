import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { RedispatchOrderShipmentUseCase } from '@modules/delivery';
import { RequestOrderCourierUseCase } from '@modules/orders';
import { assertCookingJobAction } from '../domain/cooking-job.state-machine';
import { ownKitchenJob } from '../domain/own-kitchen-job';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import { CookingJobPresenter } from './cooking-job-presenter';
import type { KitchenJobView } from './kitchen-job-view.type';

/**
 * The kitchen's «طلب المندوب» on a `ready` job (contract kitchens.md §3): the order's own
 * request-courier (`RequestOrderCourierUseCase`: the ops request audited and
 * `admin:orders` alerted, under the order lock), then the job's lock to check it is
 * still ready (COOKING_JOB_TRANSITION_NOT_ALLOWED otherwise, which rolls the request
 * back), and a shipment never dispatched is dispatched again after the commit (§6,
 * `RedispatchOrderShipmentUseCase`). No status change and no second shipment; repeat it as needed. NOT_FOUND for
 * another kitchen's job or an unassigned one.
 */
@Injectable()
export class RequestKitchenJobCourierUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'findById' | 'lockForWrite'
    >,
    @Inject(RequestOrderCourierUseCase)
    private readonly requestCourier: Pick<
      RequestOrderCourierUseCase,
      'execute'
    >,
    @Inject(RedispatchOrderShipmentUseCase)
    private readonly redispatch: Pick<
      RedispatchOrderShipmentUseCase,
      'execute'
    >,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'kitchen'>,
  ) {}

  execute(
    kitchenId: string,
    userId: string,
    id: string,
  ): Promise<KitchenJobView> {
    return this.transactions.run(async () => {
      const seen = ownKitchenJob(await this.jobs.findById(id), kitchenId);
      assertCookingJobAction(seen.status, 'request-courier');
      await this.requestCourier.execute(seen.orderId, {
        type: 'kitchen',
        id: userId,
      });
      const job = ownKitchenJob(await this.jobs.lockForWrite(id), kitchenId);
      assertCookingJobAction(job.status, 'request-courier');
      await this.redispatch.execute(job.orderId);
      const [view] = await this.present.kitchen([job]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }
}
