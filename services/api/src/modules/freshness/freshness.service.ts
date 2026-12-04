import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { runAfterCommit } from '@infra/database/run-after-commit';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { REALTIME } from '@infra/realtime/realtime.token';
import type { Realtime } from '@infra/realtime/realtime.port';
import { REALTIME_EVENTS } from '@infra/realtime/realtime.constants';
import { MediaService } from '@modules/media';
import { LockOrderUseCase, type OrderTransitionActor } from '@modules/orders';
import { VendorDirectory } from '@modules/vendors';
import type { FreshnessInput } from './freshness-input.type';
import type { FreshnessResponseDto } from './dto/freshness-response.dto';
import { validateFreshnessFiles } from './validate-freshness-files';

/** Optional proof, always authorized under the order lock before it can be replaced. */
@Injectable()
export class FreshnessService {
  constructor(
    private readonly db: DbContext,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
    @Inject(forwardRef(() => LockOrderUseCase))
    private readonly orders: Pick<LockOrderUseCase, 'execute'>,
    @Inject(MediaService)
    private readonly media: Pick<MediaService, 'findFiles' | 'getDownloadLink'>,
    @Inject(VendorDirectory)
    private readonly vendors: Pick<VendorDirectory, 'platformVendorId'>,
    @Inject(AuditLogWriter)
    private readonly audit: Pick<AuditLogWriter, 'write'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(REALTIME) private readonly realtime: Pick<Realtime, 'emitTo'>,
  ) {}

  async save(
    orderId: string,
    input: FreshnessInput,
    actor: OrderTransitionActor,
  ): Promise<FreshnessResponseDto> {
    if (actor.type === 'system')
      throw new AppError(ErrorCode.PERMISSION_DENIED);
    await this.transactions.run(async () => {
      const vendorId =
        actor.type === 'vendor'
          ? actor.vendorId
          : await this.vendors.platformVendorId();
      if (vendorId === null) throw new AppError(ErrorCode.NOT_FOUND);
      const order = await this.orders.execute(orderId, vendorId);
      if (!['preparing', 'ready'].includes(order.status))
        throw new AppError(ErrorCode.ORDER_TRANSITION_NOT_ALLOWED, {
          details: { from: order.status, to: 'freshness' },
        });
      const slaughteredAt = new Date(input.slaughteredAt);
      if (
        !Number.isFinite(slaughteredAt.getTime()) ||
        slaughteredAt > this.clock.now()
      )
        throw new AppError(ErrorCode.SLAUGHTER_TIME_INVALID);
      if (
        order.slaughteredAt != null &&
        order.slaughteredAt.getTime() !== slaughteredAt.getTime()
      )
        throw new AppError(ErrorCode.CONFLICT);
      const ids = [
        ...input.mediaIds,
        ...(input.vetStampMediaId === undefined ? [] : [input.vetStampMediaId]),
      ];
      validateFreshnessFiles(
        await this.media.findFiles(ids),
        input.mediaIds,
        input.vetStampMediaId,
        actor.id,
        order.vendorId,
      );
      const values = {
        slaughteredAt,
        vetName: input.vetName ?? null,
        vetStampMediaId: input.vetStampMediaId ?? null,
      };
      const files = input.mediaIds.map((mediaId, position) => ({
        mediaId,
        position,
      }));
      await this.query(() =>
        this.db.client.freshnessRecord.upsert({
          where: { orderId },
          create: { orderId, ...values, media: { create: files } },
          update: { ...values, media: { deleteMany: {}, create: files } },
        }),
      );
      await this.audit.write({
        actorId: actor.id,
        action: 'freshness.record.updated',
        entity: 'freshness-record',
        entityId: orderId,
        metadata: {
          mediaCount: input.mediaIds.length,
          hasVetStamp: input.vetStampMediaId !== undefined,
        },
      });
      runAfterCommit(() => {
        const payload = { orderId };
        this.realtime.emitTo(
          `vendor:${order.vendorId}`,
          REALTIME_EVENTS.orderUpdated,
          payload,
        );
        this.realtime.emitTo(
          'admin:orders',
          REALTIME_EVENTS.orderUpdated,
          payload,
        );
        this.realtime.emitTo(
          `user:${order.userId}`,
          REALTIME_EVENTS.orderUpdated,
          payload,
        );
      });
    });
    const result = await this.getForOrder(orderId);
    if (result === null) throw new AppError(ErrorCode.NOT_FOUND);
    return result;
  }

  /** Trusted caller must authorize the order first. Private links are issued outside write transactions. */
  async getForOrder(orderId: string): Promise<FreshnessResponseDto | null> {
    const row = await this.query(() =>
      this.db.client.freshnessRecord.findUnique({
        where: { orderId },
        include: {
          media: { orderBy: { position: 'asc' } },
        },
      }),
    );
    if (row === null) return null;
    const files = await this.media.findFiles(
      row.media.map((item) => item.mediaId),
    );
    const media = await Promise.all(
      row.media.map(async (item) => ({
        id: item.mediaId,
        url: (await this.media.getDownloadLink(item.mediaId)).url,
        contentType:
          files.find((file) => file.id === item.mediaId)?.contentType ?? null,
      })),
    );
    const stamp =
      row.vetStampMediaId === null
        ? null
        : (await this.media.getDownloadLink(row.vetStampMediaId)).url;
    return {
      orderId: row.orderId,
      slaughteredAt: row.slaughteredAt,
      mediaIds: row.media.map((item) => item.mediaId),
      media,
      vetName: row.vetName,
      vetStampMediaId: row.vetStampMediaId,
      vetStampUrl: stamp,
    };
  }
  private async query<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
