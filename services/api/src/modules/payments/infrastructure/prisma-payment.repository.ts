import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import type { PaymentAttempt } from '../domain/payment-attempt.type';
import type { PaymentEventRecord } from '../domain/payment-event-record.type';
import type { PaymentLateRefund } from '../domain/payment-late-refund.type';
import type { PaymentOccasionPart } from '../domain/payment-occasion-part.type';
import type { PaymentOrderEvent } from '../domain/payment-order-event.type';
import { canMovePayment } from '../domain/payment-status-transition';
import type { PaymentRecoveryRepository } from '../domain/ports/payment-recovery-repository.port';
import type { PaymentRepository } from '../domain/ports/payment-repository.port';
import { toPaymentAttempt } from './payment.mapper';

@Injectable()
export class PrismaPaymentRepository
  implements PaymentRepository, PaymentRecoveryRepository
{
  constructor(private readonly db: DbContext) {}

  async create(
    payment: Pick<
      PaymentAttempt,
      'orderId' | 'provider' | 'method' | 'amount' | 'createdAt' | 'webLocale'
    > &
      Partial<
        Pick<
          PaymentAttempt,
          | 'charityContributionId'
          | 'occasionPart'
          | 'reservedAnimalId'
          | 'visitBookingId'
        >
      >,
    idempotencyKey: string,
  ): Promise<PaymentAttempt> {
    const row = await this.query(() =>
      this.db.client.payment.create({
        data: {
          orderId: payment.orderId,
          charityContributionId: payment.charityContributionId ?? null,
          reservedAnimalId: payment.reservedAnimalId ?? null,
          visitBookingId: payment.visitBookingId ?? null,
          occasionPart: payment.occasionPart ?? null,
          provider: payment.provider,
          webLocale: payment.webLocale ?? null,
          method: payment.method,
          amountHalalas: BigInt(payment.amount.halalas),
          createdAt: payment.createdAt,
          idempotencyKey,
          status: 'initiated',
        },
      }),
    );
    return toPaymentAttempt(row);
  }

  async find(id: string): Promise<PaymentAttempt | null> {
    const row = await this.query(() =>
      this.db.client.payment.findUnique({ where: { id } }),
    );
    return row === null ? null : toPaymentAttempt(row);
  }

  async latest(orderId: string): Promise<PaymentAttempt | null> {
    const row = await this.query(() =>
      this.db.client.payment.findFirst({
        where: { orderId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return row === null ? null : toPaymentAttempt(row);
  }

  async listOfOrder(orderId: string): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: { orderId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return rows.map(toPaymentAttempt);
  }

  async capturedOfOrder(orderId: string): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: { orderId, status: 'captured' },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return rows.map(toPaymentAttempt);
  }

  async orderEvents(orderId: string): Promise<PaymentOrderEvent[]> {
    const partOf = (row: {
      id: string;
      occasionPart: PaymentOccasionPart | null;
    }) => ({
      paymentId: row.id,
      ...(row.occasionPart === null ? {} : { occasionPart: row.occasionPart }),
    });
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: { orderId },
        include: {
          ledgerEntries: {
            // Order refunds' rows (#752) already show as `order_refunds` lines (QA10 M-1).
            where: { kind: { in: ['capture', 'refund'] }, orderRefundId: null },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    );
    return rows.flatMap((row): PaymentOrderEvent[] => [
      // A captured payment keeps its capture entry when later refunded. Of the `refund` entries
      // only the late-capture auto refund's (no `order_refunds` row) is read here.
      ...row.ledgerEntries.map((entry) => ({
        kind:
          entry.kind === 'capture'
            ? ('captured' as const)
            : ('refunded' as const),
        at: entry.createdAt,
        amount: Money.of(Number(entry.amountHalalas)),
        method: row.method,
        ...partOf(row),
      })),
      ...(row.status === 'failed'
        ? [
            {
              kind: 'failed' as const,
              at: row.updatedAt,
              amount: Money.of(Number(row.amountHalalas)),
              method: row.method,
              ...partOf(row),
            },
          ]
        : []),
    ]);
  }

  async latestOfCharityContribution(
    contributionId: string,
  ): Promise<PaymentAttempt | null> {
    const row = await this.query(() =>
      this.db.client.payment.findFirst({
        where: { charityContributionId: contributionId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return row === null ? null : toPaymentAttempt(row);
  }

  async listOfReservedAnimal(animalId: string): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: { reservedAnimalId: animalId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return rows.map(toPaymentAttempt);
  }

  async listOfVisitBooking(bookingId: string): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: { visitBookingId: bookingId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
    return rows.map(toPaymentAttempt);
  }

  /** Existing rows lock in this order: order, payment, then capacity if needed. */
  async lockForWrite(id: string): Promise<PaymentAttempt | null> {
    await this.query(
      () => this.db.client.$queryRaw`
      SELECT "id" FROM "payments" WHERE "id" = ${id}::uuid FOR UPDATE
    `,
    );
    return this.find(id);
  }

  async storeIntent(
    id: string,
    providerRef: string,
    redirectUrl: string,
  ): Promise<void> {
    await this.query(() =>
      this.db.client.payment.updateMany({
        where: { id, status: 'initiated', providerRef: null },
        data: { providerRef, redirectUrl },
      }),
    );
  }

  async move(
    payment: PaymentAttempt,
    status: PaymentAttempt['status'],
  ): Promise<void> {
    if (!canMovePayment(payment.status, status)) {
      throw new AppError(ErrorCode.ORDER_NOT_PAYABLE);
    }
    const updated = await this.query(() =>
      this.db.client.payment.updateMany({
        where: { id: payment.id, status: payment.status },
        data: { status },
      }),
    );
    if (updated.count !== 1) throw new AppError(ErrorCode.TRANSACTION_CONFLICT);
    if (status === 'captured' || status === 'refunded') {
      // Ledger entry in the move's transaction (#399); full refunds only, so both carry the attempt amount.
      await this.query(() =>
        this.db.client.paymentLedgerEntry.createMany({
          data: {
            paymentId: payment.id,
            kind: status === 'captured' ? 'capture' : 'refund',
            amountHalalas: BigInt(payment.amount.halalas),
          },
          skipDuplicates: true,
        }),
      );
    }
  }

  async recordEvent(event: PaymentEventRecord): Promise<void> {
    await this.query(() =>
      this.db.client.paymentEvent.createMany({
        data: event,
        skipDuplicates: true,
      }),
    );
  }

  async startRefund(
    payment: PaymentAttempt,
    reason:
      | 'late_capture'
      | 'visit_cancel'
      | 'animal_deposit_refund' = 'late_capture',
  ): Promise<void> {
    await this.query(() =>
      this.db.client.refund.create({
        data: {
          paymentId: payment.id,
          amountHalalas: BigInt(payment.amount.halalas),
          status: 'pending',
          reason,
        },
      }),
    );
  }

  async hasPendingRefund(paymentId: string): Promise<boolean> {
    const refund = await this.query(() =>
      this.db.client.refund.findUnique({
        where: { paymentId },
        select: { status: true },
      }),
    );
    return refund?.status === 'pending';
  }

  async listPendingLateRefunds(
    createdBefore: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.refund.findMany({
        where: {
          status: 'pending',
          createdAt: { lte: createdBefore },
          ...(excludePaymentIds && excludePaymentIds.length > 0
            ? { paymentId: { notIn: [...excludePaymentIds] } }
            : {}),
          payment: {
            OR: [
              { orderId: { not: null } },
              { charityContributionId: { not: null } },
            ],
            visitBookingId: null,
            reservedAnimalId: null,
          },
        },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit,
        include: { payment: true },
      }),
    );
    return rows.map((row) => toPaymentAttempt(row.payment));
  }

  async listRecentlyCancelledOrderPayments(
    updatedSince: Date,
    limit: number,
    excludePaymentIds?: readonly string[],
  ): Promise<PaymentAttempt[]> {
    const rows = await this.query(() =>
      this.db.client.payment.findMany({
        where: {
          orderId: { not: null },
          status: 'cancelled',
          providerRef: { not: null },
          updatedAt: { gte: updatedSince },
          ...(excludePaymentIds && excludePaymentIds.length > 0
            ? { id: { notIn: [...excludePaymentIds] } }
            : {}),
        },
        orderBy: [{ updatedAt: 'asc' }, { id: 'asc' }],
        take: limit,
      }),
    );
    return rows.map(toPaymentAttempt);
  }

  async lateRefundOf(paymentId: string): Promise<PaymentLateRefund | null> {
    const refund = await this.query(() =>
      this.db.client.refund.findUnique({ where: { paymentId } }),
    );
    return refund === null
      ? null
      : {
          id: refund.id,
          paymentId: refund.paymentId,
          amount: Money.of(Number(refund.amountHalalas)),
          status: refund.status,
          reason: refund.reason,
          createdAt: refund.createdAt,
        };
  }

  async completeRefund(paymentId: string, providerRef: string): Promise<void> {
    await this.query(() =>
      this.db.client.refund.update({
        where: { paymentId },
        data: { providerRef, status: 'refunded' },
      }),
    );
  }

  async recordOrderRefundLedger(
    paymentId: string,
    orderRefundId: string,
    amount: Money,
  ): Promise<void> {
    await this.query(() =>
      this.db.client.paymentLedgerEntry.createMany({
        data: {
          paymentId,
          orderRefundId,
          kind: 'refund',
          amountHalalas: BigInt(amount.halalas),
        },
        skipDuplicates: true,
      }),
    );
  }

  private async query<T>(run: () => Promise<T>): Promise<T> {
    try {
      return await run();
    } catch (error) {
      mapPrismaError(error);
    }
  }
}
