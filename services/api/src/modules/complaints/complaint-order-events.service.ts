import { Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import type { OrderComplaintEvents, OrderTimelineEvent } from '@modules/orders';

/**
 * The orders' `OrderComplaintEvents`: each complaint about the order opened (by its
 * customer), and resolved or rejected (by the admin who closed it), by its number `C-12`.
 */
@Injectable()
export class ComplaintOrderEventsService implements OrderComplaintEvents {
  constructor(private readonly db: DbContext) {}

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
