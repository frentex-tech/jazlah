import { forwardRef, Inject, Injectable, Optional } from '@nestjs/common';
import { FreshnessService } from '@modules/freshness';
import { FindOrderCourierUseCase } from '../application/find-order-courier.use-case';
import { ReadCanComplainUseCase } from '../application/read-can-complain.use-case';
import { ReadOrderCancellationUseCase } from '../application/read-order-cancellation.use-case';
import { ReadOrderPaymentUseCase } from '../application/read-order-payment.use-case';
import { ReadOrderTimelineUseCase } from '../application/read-order-timeline.use-case';
import type { Order } from '../domain/order.type';
import type { OrderCookingJob } from '../domain/order-cooking-job.type';
import {
  ORDER_COOKING_JOBS,
  type OrderCookingJobs,
} from '../domain/ports/order-cooking-jobs.port';
import { OrderResponseDto } from './dto/order-response.dto';
import { toOrderRefundResponse } from './to-order-refund-response';
import { toOrderResponse } from './to-order-response';
import { toOrderTimelineResponse } from './to-order-timeline-response';

/**
 * The order detail each audience's GET answers, built in one place so every endpoint that
 * answers an order (a transition, a note, a cancel or refund) answers exactly what GET would
 * (QA H-4, J-1): payment, courier, `canCancel`, refunds, for customers `canComplain`, and for admins the timeline and what
 * can still be refunded, for customers the freshness proof (QA8 K-2: the store's too), and
 * for every audience the cooking job (KIT-API-2: the whole job for admins and the store only).
 */
@Injectable()
export class OrderDetailResponder {
  constructor(
    private readonly readPayment: ReadOrderPaymentUseCase,
    private readonly findCourier: FindOrderCourierUseCase,
    private readonly cancellation: ReadOrderCancellationUseCase,
    private readonly timeline: ReadOrderTimelineUseCase,
    private readonly canComplain: ReadCanComplainUseCase,
    @Inject(forwardRef(() => FreshnessService))
    private readonly freshness: FreshnessService,
    @Optional()
    @Inject(ORDER_COOKING_JOBS)
    private readonly cooking?: OrderCookingJobs,
  ) {}

  async admin(found: Order): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(found);
    const { canCancel, refunds, refundable } = await this.cancellation.execute(
      order,
      'admin',
    );
    const timeline = await this.timeline.execute(order, refunds);
    return {
      ...toOrderResponse(
        order,
        'admin',
        payment,
        await this.findCourier.execute(order.id),
        await this.cookingJobOf(order.id, 'staff'),
      ),
      canCancel,
      timeline: timeline.map(toOrderTimelineResponse),
      refunds: refunds.map(toOrderRefundResponse),
      refundableHalalas: refundable.total.halalas,
      refundableCardHalalas: refundable.card.halalas,
    };
  }

  /** What the store sees: payment and courier, no refunds, timeline or freshness (QA8 K-2). */
  async vendor(found: Order): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(found);
    return toOrderResponse(
      order,
      'vendor',
      payment,
      await this.findCourier.execute(order.id),
      await this.cookingJobOf(order.id, 'staff'),
    );
  }

  async customer(found: Order): Promise<OrderResponseDto> {
    const { order, payment } = await this.readPayment.execute(found);
    const { canCancel, refunds } = await this.cancellation.execute(
      order,
      'customer',
    );
    return {
      ...toOrderResponse(
        order,
        'customer',
        payment,
        await this.findCourier.execute(order.id),
        await this.cookingJobOf(order.id, 'customer'),
      ),
      freshness: await this.freshness.getForOrder(order.id),
      canCancel,
      canComplain: await this.canComplain.execute(order),
      refunds: refunds.map(toOrderRefundResponse),
    };
  }

  private async cookingJobOf(
    orderId: string,
    audience: 'customer' | 'staff',
  ): Promise<OrderCookingJob | null> {
    return (await this.cooking?.jobOf(orderId, audience)) ?? null;
  }
}
