import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import { assertCookingJobAction } from '../domain/cooking-job.state-machine';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import type { AdminCookingJobView } from './admin-cooking-job-view.type';
import { CookingJobPresenter } from './cooking-job-presenter';
import { notifyKitchen } from './notify-kitchen';

/**
 * An admin records Jazlah's driver taking the meat to the kitchen (D-3, contract
 * kitchens.md §3), under the job's lock: `meat_preparing` → `meat_sent`, else
 * COOKING_JOB_TRANSITION_NOT_ALLOWED (a double submit gets it too). Audited
 * (`kitchens.job.meat_sent`); `kitchen.job.updated` to the kitchen.
 */
@Injectable()
export class MarkCookingJobMeatSentUseCase {
  constructor(
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<
      CookingJobRepository,
      'lockForWrite' | 'update'
    >,
    @Inject(CookingJobPresenter)
    private readonly present: Pick<CookingJobPresenter, 'admin'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(
    id: string,
    courier: Readonly<{ name: string; phone: string }>,
    adminId: string,
  ): Promise<AdminCookingJobView> {
    return this.transactions.run(async () => {
      const job = await this.jobs.lockForWrite(id);
      if (job === null) throw new AppError(ErrorCode.NOT_FOUND);
      assertCookingJobAction(job.status, 'meat-sent');
      const updated = await this.jobs.update(job.id, {
        status: 'meat_sent',
        meatSentAt: this.clock.now(),
        meatCourier: courier,
      });
      await this.audit.write({
        actorId: adminId,
        ...COOKING_AUDIT.jobMeatSent,
        entityId: job.id,
        entityLabel: job.order.number,
        metadata: { orderId: job.orderId, courierName: courier.name },
      });
      if (job.kitchen !== null) {
        notifyKitchen(this.realtime, job.kitchen.id, 'updated', job.id);
      }
      const [view] = await this.present.admin([updated]);
      if (view === undefined) throw new AppError(ErrorCode.NOT_FOUND);
      return view;
    });
  }
}
