import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import type {
  Order,
  OrderComplaintEvents,
  OrderTimelineEvent,
} from '@modules/orders';
import {
  FeatureFlagsService,
  OperationsSettingsService,
} from '@modules/settings';
import { isComplaintWindowOpen } from './assert-complaint-window-open';

/**
 * The orders' `OrderComplaintEvents`: each complaint about the order opened (by its
 * customer), and resolved or rejected (by the admin who closed it), by its number `C-12`;
 * and whether a complaint can be sent now (the rules `CustomerComplaintsService.create` enforces).
 */
@Injectable()
export class ComplaintOrderEventsService implements OrderComplaintEvents {
  constructor(
    private readonly db: DbContext,
    // Narrowed to what is used, so a unit test passes plain objects.
    @Inject(OperationsSettingsService)
    private readonly settings: Pick<OperationsSettingsService, 'current'>,
    @Inject(FeatureFlagsService)
    private readonly flags: Pick<FeatureFlagsService, 'isEnabled'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** `features.complaints` on, within `complaintWindowHours` of delivery or collection, and no pending complaint. */
  async canComplainAbout(
    order: Pick<Order, 'id' | 'history'>,
  ): Promise<boolean> {
    const [{ complaintWindowHours }, enabled] = await Promise.all([
      this.settings.current(),
      this.flags.isEnabled('complaints'),
    ]);
    if (
      !enabled ||
      !isComplaintWindowOpen(
        order.history,
        complaintWindowHours,
        this.clock.now(),
      )
    ) {
      return false;
    }
    const open = await this.db.client.complaint.findFirst({
      where: { orderId: order.id, status: 'pending' },
      select: { id: true },
    });
    return open === null;
  }

  async complaintEventsOf(orderId: string): Promise<OrderTimelineEvent[]> {
    const rows = await this.db.client.complaint.findMany({
      where: { orderId },
      select: {
        number: true,
        userId: true,
        status: true,
        resolvedById: true,
        resolvedAt: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    return rows.flatMap((row): OrderTimelineEvent[] => [
      {
        at: row.createdAt,
        kind: 'complaint_opened',
        detail: `C-${row.number}`,
        state: null,
        amount: null,
        actorId: row.userId,
      },
      ...(row.status === 'pending' || row.resolvedAt === null
        ? []
        : [
            {
              at: row.resolvedAt,
              kind:
                row.status === 'resolved'
                  ? ('complaint_resolved' as const)
                  : ('complaint_rejected' as const),
              detail: `C-${row.number}`,
              state: null,
              amount: null,
              actorId: row.resolvedById,
            },
          ]),
    ]);
  }
}
