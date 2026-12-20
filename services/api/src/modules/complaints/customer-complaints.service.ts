import { Inject, Injectable } from '@nestjs/common';
import type { PageQueryDto } from '@common/dto/page-query.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPage } from '@common/pagination/to-page';
import { toPageRequest } from '@common/pagination/to-page-request';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { DbContext } from '@infra/database/db-context';
import { IdempotencyRunner } from '@infra/database/idempotency-runner';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { FindCustomerOrderUseCase, type REFUND_CHOICES } from '@modules/orders';
import { OperationsSettingsService } from '@modules/settings';
import { assertComplaintWindowOpen } from './assert-complaint-window-open';
import { ComplaintPhotosService } from './complaint-photos.service';
import type { ComplaintRow } from './complaint-row.type';
import type { ComplaintPageResponseDto } from './dto/complaint-page-response.dto';
import type { ComplaintResponseDto } from './dto/complaint-response.dto';
import type { CreateComplaintDto } from './dto/create-complaint.dto';

const OPERATION = 'complaint-create';

/**
 * A customer's complaints (CAN-API-1): sending one about a received order, within
 * `complaintWindowHours` of its delivery or collection, with up to 5 private photos, and
 * reading their own. The Idempotency-Key answers a retry with the first complaint; the
 * same key with another body is IDEMPOTENCY_KEY_REUSED.
 */
@Injectable()
export class CustomerComplaintsService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
    private readonly idempotency: IdempotencyRunner,
    private readonly orders: FindCustomerOrderUseCase,
    private readonly settings: OperationsSettingsService,
    private readonly photos: ComplaintPhotosService,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async create(
    userId: string,
    orderId: string,
    body: CreateComplaintDto,
    idempotencyKey: string,
  ): Promise<ComplaintResponseDto> {
    const fingerprint = JSON.stringify([
      orderId,
      body.type,
      body.description,
      body.mediaIds,
    ]);
    const first = await this.transactions.run(() =>
      this.idempotency.runOnce(
        OPERATION,
        `${userId}:${idempotencyKey}`,
        async () => {
          const order = await this.orders.execute(userId, orderId);
          const { complaintWindowHours } = await this.settings.current();
          assertComplaintWindowOpen(
            order.history,
            complaintWindowHours,
            this.clock.now(),
          );
          await this.photos.assertUsable(body.mediaIds, userId);
          // The order row lock makes two complaints sent at once wait for each other.
          await this.db.client
            .$executeRaw`SELECT 1 FROM "orders" WHERE "id" = ${orderId}::uuid FOR UPDATE`;
          const open = await this.db.client.complaint.findFirst({
            where: { orderId, status: 'pending' },
            select: { id: true },
          });
          if (open !== null) {
            throw new AppError(ErrorCode.COMPLAINT_ALREADY_OPEN, {
              details: { complaintId: open.id },
            });
          }
          const created = await this.db.client.complaint.create({
            data: {
              userId,
              orderId,
              orderNumber: order.number,
              vendorId: order.vendorId,
              reason: body.type,
              text: body.description,
              mediaIds: body.mediaIds,
            },
            select: { id: true },
          });
          return { complaintId: created.id, fingerprint };
        },
      ),
    );
    if (first.fingerprint !== fingerprint) {
      throw new AppError(ErrorCode.IDEMPOTENCY_KEY_REUSED);
    }
    return this.get(userId, first.complaintId);
  }

  /** Newest first. */
  async list(
    userId: string,
    query: PageQueryDto,
  ): Promise<ComplaintPageResponseDto> {
    const page = toPageRequest(query);
    const rows = await this.db.client.complaint.findMany({
      where: { userId, ...keysetAfter(page.cursor) },
      orderBy: [...KEYSET_ORDER],
      take: page.limit + 1,
    });
    const complaints = toPage(rows, page.limit);
    return {
      items: await Promise.all(
        complaints.items.map((row) => this.toResponse(row)),
      ),
      nextCursor: toNextCursor(complaints),
    };
  }

  /** The customer's complaint; NOT_FOUND for another customer's. */
  async get(userId: string, id: string): Promise<ComplaintResponseDto> {
    const row = await this.db.client.complaint.findFirst({
      where: { id, userId },
    });
    if (row === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return this.toResponse(row);
  }

  private async toResponse(row: ComplaintRow): Promise<ComplaintResponseDto> {
    return {
      id: row.id,
      number: `C-${row.number}`,
      orderId: row.orderId,
      orderNumber: row.orderNumber,
      type: row.reason,
      description: row.text,
      photoUrls: await this.photos.linksOf(row.mediaIds),
      status:
        row.status !== 'pending'
          ? row.status
          : row.assigneeId === null
            ? 'open'
            : 'in_review',
      adminReply: row.replyToCustomer,
      refundHalalas: row.refundHalalas,
      refundDestination: row.refundDestination as
        (typeof REFUND_CHOICES)[number] | null,
      createdAt: row.createdAt,
      resolvedAt: row.resolvedAt,
    };
  }
}
