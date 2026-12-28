import {
  ApiProperty,
  ApiPropertyOptional,
  type ApiPropertyOptions,
  getSchemaPath,
} from '@nestjs/swagger';
import { FreshnessResponseDto } from '@modules/freshness';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { PAYMENT_METHOD_NAMES } from '@modules/payments';
import { FULFILMENT_METHODS } from '../../domain/fulfilment-methods.constants';
import type { OrderCookingJob } from '../../domain/order-cooking-job.type';
import { ORDER_STATUSES } from '../../domain/order-statuses.constants';
import { ORDER_SOURCES } from '../../domain/order-sources.constants';
import type { OrderSource } from '../../domain/order-source.type';
import { ORDER_TYPES } from '../../domain/order-types.constants';
import { OrderAddressResponseDto } from './order-address-response.dto';
import { OrderAdhaResponseDto } from './order-adha-response.dto';
import { OrderCustomerResponseDto } from './order-customer-response.dto';
import { OrderHistoryEntryResponseDto } from './order-history-entry-response.dto';
import { OrderItemResponseDto } from './order-item-response.dto';
import { OrderPaymentSummaryResponseDto } from './order-payment-summary-response.dto';
import { OrderRefundResponseDto } from './order-refund-response.dto';
import { OrderTimelineEntryResponseDto } from './order-timeline-entry-response.dto';
import { OrderVendorResponseDto } from './order-vendor-response.dto';
import { PickupPointResponseDto } from './pickup-point-response.dto';
import { OrderCourierResponseDto } from './order-courier-response.dto';

/** One order, the same shape for the customer app and the dashboard: the list row plus its lines, place, money, payment, refunds and history. */
export class OrderResponseDto {
  @ApiPropertyOptional({
    type: FreshnessResponseDto,
    nullable: true,
    description:
      'Optional freshness proof with private media links; included on authorized customer detail. Null without a record.',
  })
  freshness?: FreshnessResponseDto | null;

  @ApiPropertyOptional({
    type: Date,
    nullable: true,
    description: 'Recorded slaughter time (UTC), null before it is supplied.',
    example: '2026-12-03T08:00:00.000Z',
  })
  slaughteredAt?: Date | null;

  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The order (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'JZ-261122-0042',
    description:
      'The order number customers and staff quote: `JZ-` + the Riyadh date `YYMMDD` + `-` + a 4-digit sequence of that day.',
  })
  number!: string;

  @ApiProperty({
    enum: ORDER_STATUSES,
    enumName: 'OrderStatus',
    example: 'confirmed',
    description: 'Where the order is.',
  })
  status!: (typeof ORDER_STATUSES)[number];

  @ApiProperty({
    enum: ORDER_TYPES,
    enumName: 'OrderType',
    example: 'carcass',
    description:
      'The kind of order, from its lines; `mixed` for several kinds.',
  })
  orderType!: (typeof ORDER_TYPES)[number];

  @ApiProperty({
    enum: FULFILMENT_METHODS,
    enumName: 'FulfilmentMethod',
    example: 'delivery',
    description: 'Delivered or picked up.',
  })
  fulfilment!: (typeof FULFILMENT_METHODS)[number];

  @ApiProperty({
    example: '2026-11-24',
    description: 'The delivery or pickup day, Riyadh calendar `yyyy-MM-dd`.',
  })
  fulfilmentDate!: string;

  @ApiProperty({
    type: OrderVendorResponseDto,
    description: 'The store that fulfils it.',
  })
  vendor!: OrderVendorResponseDto;

  @ApiProperty({
    type: OrderCustomerResponseDto,
    description: 'Who placed it.',
  })
  customer!: OrderCustomerResponseDto;

  @ApiProperty({
    enum: PAYMENT_METHOD_NAMES,
    enumName: 'PaymentMethod',
    example: 'mada',
    description: 'The method chosen (beside any wallet part).',
  })
  paymentMethod!: (typeof PAYMENT_METHOD_NAMES)[number];

  @ApiProperty({
    type: 'integer',
    example: 196_500,
    description: 'What the customer pays in all, in halalas, VAT included.',
  })
  totalHalalas!: number;

  @ApiProperty({
    example: '2026-11-22T10:00:00.000Z',
    description: 'When it was placed (UTC).',
  })
  createdAt!: Date;

  @ApiProperty({
    type: [OrderItemResponseDto],
    description: 'The lines, in the order added.',
  })
  items!: OrderItemResponseDto[];

  @ApiProperty({
    type: OrderAddressResponseDto,
    nullable: true,
    description: 'The delivery address as placed; null for pickup.',
  })
  address!: OrderAddressResponseDto | null;

  @ApiProperty({
    type: PickupPointResponseDto,
    nullable: true,
    description: 'Where to collect it; null for delivery.',
  })
  pickupPoint!: PickupPointResponseDto | null;

  @ApiProperty({
    type: TimeWindowDto,
    nullable: true,
    description:
      'The delivery window, Riyadh time; null for pickup (see pickupPoint.hours), except an Eid al-Adha order, which answers its slot window, and an occasion order, which answers its request’s event window.',
  })
  window!: TimeWindowDto | null;

  @ApiProperty({
    type: OrderAdhaResponseDto,
    nullable: true,
    description:
      'An Eid al-Adha order’s slot and the customer’s cancel deadline (ADH-API-1 #131); null for every other order.',
  })
  adha!: OrderAdhaResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 194_000,
    description: 'The lines’ total, in halalas, VAT included.',
  })
  subtotalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'The coupon discount, in halalas; 0 for none. Never applied to the delivery fee.',
  })
  discountHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'The loyalty points redeemed, in halalas, taken after the coupon; 0 for none. Never applied to the delivery fee. total = subtotal - discount - pointsDiscount + deliveryFee.',
  })
  pointsDiscountHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 2500,
    description: 'The delivery fee, in halalas; 0 for pickup.',
  })
  deliveryFeeHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'An occasion quote’s services (slaughter, cutting, packing), in halalas, inside totalHalalas; 0 for every other order. total = subtotal - discount - pointsDiscount + deliveryFee + serviceFee.',
  })
  serviceFeeHalalas!: number;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The occasion request the order was made for (GET …/occasions/{id}); null for every other order.',
  })
  occasionRequestId!: string | null;

  @ApiPropertyOptional({
    enum: ORDER_SOURCES,
    enumName: 'OrderSource',
    example: 'cart',
    description:
      'Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  source!: OrderSource;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The reserved animal the order slaughters (GET …/animals/{id}); null for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  reservedAnimalId!: string | null;

  @ApiPropertyOptional({
    example: 0,
    description:
      'The reserved animal’s deposit, already paid and subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  depositHalalas!: number;

  @ApiPropertyOptional({
    example: 0,
    description:
      'The farm-visit fee credited to the reserved animal, subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  visitFeeCreditHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 196_500,
    description:
      'What was paid so far, in halalas: the wallet part, the card part and the cash collected (payment.walletPaidHalalas + payment.cardOrCashPaidHalalas). An occasion order with only its deposit captured shows the deposit.',
  })
  paidHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'The cash to collect at delivery or pickup, in halalas: a COD order its total less the wallet part held; an occasion order with its balance in cash, that balance; 0 for every other order.',
  })
  cashToCollectHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 25630,
    description:
      'The VAT inside totalHalalas: round half up of total × 15 / 115.',
  })
  vatHalalas!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'EID15',
    description: 'The coupon applied, upper case; null for none.',
  })
  couponCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The customer’s note on the order; null for none.',
  })
  notes!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Admin responses: the admin team’s internal note (PATCH …/orders/{id}/internal-note); null for none, and always null in the customer app and the store’s responses.',
  })
  internalNote!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Why it was cancelled; for a rejected COD order this is the vendor’s or admin’s required transition note; `occasion_cancelled` when the customer cancels an occasion without a reason. Null otherwise.',
  })
  cancelReason!: string | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-11-22T10:15:00.000Z',
    description:
      'The online payment deadline, 15 minutes after placement. Null for cash on delivery.',
  })
  expiresAt!: Date | null;

  @ApiProperty({
    type: OrderPaymentSummaryResponseDto,
    description: 'How it is paid.',
  })
  payment!: OrderPaymentSummaryResponseDto;

  @ApiProperty({
    type: [OrderRefundResponseDto],
    description: 'Refunds made; empty for none (Sprint 4).',
  })
  refunds!: OrderRefundResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'Admin order detail: what can still be refunded, in halalas (the captured card payment and the wallet part still held, less refunds not failed). 0 in the customer app and the store’s responses; the admin actions answer it as the detail does.',
  })
  refundableHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'Admin order detail: the part of `refundableHalalas` that can still go back to the card that paid (what the card paid less its card refunds not failed; 0 without a captured card payment, or once all of it is refunded). 0 in the customer app and the store’s responses.',
  })
  refundableCardHalalas!: number;

  @ApiProperty({
    type: [OrderHistoryEntryResponseDto],
    description: 'Every move of the order, oldest first.',
  })
  history!: OrderHistoryEntryResponseDto[];

  @ApiProperty({
    type: [OrderTimelineEntryResponseDto],
    description:
      'Admin order detail: everything that happened to the order, oldest first, in one list (status moves, card payments captured or failed, refunds, couriers assigned, reschedules, complaints opened and closed). Empty in the customer app and the store’s responses; the admin actions answer it as the detail does.',
  })
  timeline!: OrderTimelineEntryResponseDto[];

  @ApiProperty({
    enum: ORDER_STATUSES,
    enumName: 'OrderStatus',
    isArray: true,
    example: ['confirmed', 'cancelled'],
    description:
      'The statuses this caller may move it to now with POST …/orders/{id}/transition, from the order state machine; empty for none. Customers cannot move order statuses in Sprint 3.',
  })
  allowedTransitions!: (typeof ORDER_STATUSES)[number][];

  @ApiProperty({
    example: false,
    description:
      'Whether the caller’s cancel-with-refund route takes the order now, while `features.cancellation` is on. Customer app: show «إلغاء الطلب» (before the store starts preparing; an Eid al-Adha order also only until `adha.cancelUntil`). Admin order detail: enable «إلغاء واسترداد» (POST /v1/admin/orders/{id}/cancel: any stage before delivery; not `allowedTransitions`). False in the store’s responses; the actions answer it as the detail does.',
  })
  canCancel!: boolean;

  @ApiProperty({
    example: false,
    description:
      'Customer app: show «عندي مشكلة». True only for a delivered or collected order within `complaintWindowHours` of its (last) delivery or collection, while `features.complaints` is on and the order has no open complaint (POST /v1/customer/orders/{id}/complaints takes it then). False in the admin’s and the store’s responses and when an order is just placed or paid.',
  })
  canComplain!: boolean;

  @ApiProperty({
    type: OrderCourierResponseDto,
    nullable: true,
    description:
      'The manual courier recorded on a delivery order’s shipment (by the admin or the store); null until one is recorded, and for pickup.',
  })
  courier!: OrderCourierResponseDto | null;

  // By schema name: the cooking module owns OrderCookingJobResponseDto (and registers it),
  // and it imports this module, so this one cannot import it (DECISIONS.md, KIT-API-2).
  // The same schema as a class `type` gave (`type: object` beside the `allOf`); swagger's
  // option types want `properties` with `type: 'object'`, so the literal is asserted.
  @ApiPropertyOptional({
    type: 'object',
    allOf: [{ $ref: getSchemaPath('OrderCookingJobResponseDto') }],
    nullable: true,
    description:
      'The cooking job of a cooking order (KIT-API-2): the customer’s steps, and the whole job in `job` for admins and the store; null without a job or while `features.kitchens` is off. Always sent by the API; optional in the schema only so clients built before it still compile.',
  } as ApiPropertyOptions)
  cookingJob!: OrderCookingJob | null;
}
