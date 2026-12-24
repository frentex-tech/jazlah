import { Inject, Injectable, Optional } from '@nestjs/common';
import {
  ORDER_AUDIT_TRAIL,
  type OrderAuditEntry,
  type OrderAuditTrail,
  type OrderCookingEvents,
  type OrderTimelineEvent,
} from '@modules/orders';
import { COOKING_AUDIT } from '../domain/cooking-audit-actions.constants';
import {
  COOKING_JOB_REPOSITORY,
  type CookingJobRepository,
} from '../domain/ports/cooking-job.repository.port';
import {
  COOKING_KITCHENS,
  type CookingKitchens,
} from '../domain/ports/cooking-kitchens.port';

const ENTITY = COOKING_AUDIT.jobAssigned.entity;

/**
 * The orders' `ORDER_COOKING_EVENTS` (contract kitchens.md §5.6): the admin timeline's
 * lines of the order's cooking job. From its audit (none without `ORDER_AUDIT_TRAIL`):
 * each kitchen given (`cooking_assigned`, auto or by an admin, its name), the meat sent
 * (`cooking_meat_sent`, the driver), each move to another day (`cooking_rescheduled`,
 * the date). From its steps: the meat received, cooking started, ready (the kitchen's
 * name, the kitchen as their actor: no step keeps its user). A kitchen is named in
 * English too (`detailEn`, QA K-4); a driver's name is free text, the same in both.
 * A reschedule's lines come before the kitchen it moved the job to (one transaction,
 * one audit time, QA K-4). No money lines. Reads only.
 */
@Injectable()
export class ReadOrderCookingEventsUseCase implements OrderCookingEvents {
  constructor(
    @Inject(COOKING_JOB_REPOSITORY)
    private readonly jobs: Pick<CookingJobRepository, 'findOfOrder'>,
    @Inject(COOKING_KITCHENS)
    private readonly kitchens: Pick<CookingKitchens, 'listOn'>,
    @Optional()
    @Inject(ORDER_AUDIT_TRAIL)
    private readonly audit?: OrderAuditTrail,
  ) {}

  async cookingEventsOf(orderId: string): Promise<OrderTimelineEvent[]> {
    const job = await this.jobs.findOfOrder(orderId);
    if (job === null) return [];
    const entries = (action: string) =>
      this.audit?.entriesOfEntity(ENTITY, job.id, action) ?? [];
    const [assigned, reassigned, meatSent, rescheduled] = await Promise.all([
      entries(COOKING_AUDIT.jobAssigned.action),
      entries(COOKING_AUDIT.jobReassigned.action),
      entries(COOKING_AUDIT.jobMeatSent.action),
      entries(COOKING_AUDIT.jobRescheduled.action),
    ]);
    // The kitchens' names by id, for the English lines of audits that kept the Arabic one.
    const names = new Map(
      assigned.length + reassigned.length === 0
        ? []
        : (await this.kitchens.listOn(job.dueDate)).map(
            (kitchen) => [kitchen.id, kitchen.name] as const,
          ),
    );
    const line = (
      kind: OrderTimelineEvent['kind'],
      entry: OrderAuditEntry,
      key: string,
    ): OrderTimelineEvent => {
      const value = entry.metadata?.[key];
      const kitchenId = entry.metadata?.['kitchenId'];
      const en =
        typeof kitchenId === 'string' ? names.get(kitchenId)?.en : undefined;
      return {
        at: entry.at,
        kind,
        detail: typeof value === 'string' ? value : null,
        ...(en === undefined ? {} : { detailEn: en }),
        state: null,
        amount: null,
        actorId: entry.actorId,
      };
    };
    const kitchen = job.kitchen?.name ?? null;
    const steps = (
      [
        ['cooking_received', job.timestamps.meatReceivedAt],
        ['cooking_started', job.timestamps.cookingAt],
        ['cooking_ready', job.timestamps.readyAt],
      ] as const
    ).flatMap(([kind, at]) =>
      at === null
        ? []
        : [
            {
              at,
              kind,
              detail: kitchen?.ar ?? null,
              ...(kitchen === null ? {} : { detailEn: kitchen.en }),
              state: null,
              amount: null,
              actorId: null,
              actorName: kitchen?.ar ?? null,
            },
          ],
    );
    // A stable sort: at one time (a reschedule's own kitchen move), this order holds.
    return [
      ...rescheduled.map((entry) =>
        line('cooking_rescheduled', entry, 'toDate'),
      ),
      ...[...assigned, ...reassigned].map((entry) =>
        line('cooking_assigned', entry, 'kitchenName'),
      ),
      ...meatSent.map((entry) =>
        line('cooking_meat_sent', entry, 'courierName'),
      ),
      ...steps,
    ].sort((a, b) => a.at.getTime() - b.at.getTime());
  }
}
