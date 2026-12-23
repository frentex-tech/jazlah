import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { OCCASION_ACTIONS } from '../../domain/occasion-actions.constants';
import { OCCASION_ACTOR_TYPES } from '../../domain/occasion-actor-types.constants';
import { OCCASION_FULFILMENTS } from '../../domain/occasion-fulfilments.constants';
import { OCCASION_REQUEST_STATUSES } from '../../domain/occasion-request-statuses.constants';
import { OCCASION_REVIEW_REASONS } from '../../domain/occasion-review-reasons.constants';
import { AdminOccasionAddressResponseDto } from './admin-occasion-address-response.dto';
import { AdminOccasionBreakdownEntryResponseDto } from './admin-occasion-breakdown-entry-response.dto';
import { AdminOccasionCustomerResponseDto } from './admin-occasion-customer-response.dto';
import { AdminOccasionLineResponseDto } from './admin-occasion-line-response.dto';
import { AdminOccasionPaymentPartResponseDto } from './admin-occasion-payment-part-response.dto';
import { AdminOccasionPickupPointResponseDto } from './admin-occasion-pickup-point-response.dto';
import { AdminOccasionQuoteResponseDto } from './admin-occasion-quote-response.dto';
import { AdminOccasionRefundResponseDto } from './admin-occasion-refund-response.dto';
import { AdminOccasionTimelineEntryResponseDto } from './admin-occasion-timeline-entry-response.dto';
import { AdminOccasionTypeResponseDto } from './admin-occasion-type-response.dto';

/**
 * An occasion request as admins see it (contract §5.2): every field of the customer
 * detail but `refundOnCancelHalalas` and `paymentMethods`, plus `customer`,
 * `quote.quotedBy` and the admin `allowedActions`.
 */
export class AdminOccasionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '4e2a9c71-8b3d-4f60-a1e5-7c9d0b2f3a48',
    description: 'The request (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'OC-1043', description: 'The request number.' })
  number!: string;

  @ApiProperty({
    enum: OCCASION_REQUEST_STATUSES,
    enumName: 'OccasionRequestStatus',
    example: 'quoted',
    description: 'Where the request is (contract §3).',
  })
  status!: (typeof OCCASION_REQUEST_STATUSES)[number];

  @ApiProperty({
    type: AdminOccasionTypeResponseDto,
    description: 'The occasion.',
  })
  type!: AdminOccasionTypeResponseDto;

  @ApiProperty({
    type: AdminOccasionCustomerResponseDto,
    description: 'Who made it.',
  })
  customer!: AdminOccasionCustomerResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The lines in short (`8 × حري كبير`).',
  })
  summary!: LocalizedTextResponseDto;

  @ApiProperty({ example: 'خالد العتيبي', description: 'The host’s name.' })
  hostName!: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 300,
    description: 'How many guests; null if not given.',
  })
  guestCount!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 8,
    description: 'Carcasses in all.',
  })
  carcasses!: number;

  @ApiProperty({
    format: 'date',
    example: '2027-01-20',
    description: 'The event day (Riyadh).',
  })
  eventDate!: string;

  @ApiProperty({
    type: TimeWindowDto,
    description: 'The arrival window (Riyadh).',
  })
  window!: TimeWindowDto;

  @ApiProperty({
    enum: OCCASION_FULFILMENTS,
    enumName: 'OccasionFulfilment',
    example: 'delivery',
    description: 'Delivered, or collected at the pickup point.',
  })
  fulfilment!: (typeof OCCASION_FULFILMENTS)[number];

  @ApiProperty({
    type: AdminOccasionAddressResponseDto,
    nullable: true,
    description: 'Where to deliver, as it was at the request; null for pickup.',
  })
  address!: AdminOccasionAddressResponseDto | null;

  @ApiProperty({
    type: AdminOccasionPickupPointResponseDto,
    nullable: true,
    description: 'Where it is collected; null for delivery.',
  })
  pickupPoint!: AdminOccasionPickupPointResponseDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'How to find the place; null without one.',
  })
  locationNote!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The customer’s notes; null without any.',
  })
  notes!: string | null;

  @ApiProperty({
    type: [AdminOccasionLineResponseDto],
    description: 'The lines.',
  })
  lines!: AdminOccasionLineResponseDto[];

  @ApiProperty({
    type: [AdminOccasionBreakdownEntryResponseDto],
    description: 'How the total is made.',
  })
  breakdown!: AdminOccasionBreakdownEntryResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 1104000,
    description: 'The estimate at the request, in halalas; never changes.',
  })
  estimateHalalas!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 998567,
    description: 'The quote, in halalas; null while `needs_quote`.',
  })
  quotedHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 998567,
    description:
      'The quote, or the estimate while `needs_quote`, in halalas, VAT included.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 130248,
    description:
      'The VAT inside the total (15/115, half up), in halalas; informational.',
  })
  vatHalalas!: number;

  @ApiProperty({
    enum: OCCASION_REVIEW_REASONS,
    enumName: 'OccasionReviewReason',
    nullable: true,
    example: 'carcasses',
    description:
      'Why it needed an admin quote; null when quoted automatically.',
  })
  reviewReason!: (typeof OCCASION_REVIEW_REASONS)[number] | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The customer’s change request; null without one.',
  })
  changeRequestNote!: string | null;

  @ApiProperty({
    type: AdminOccasionQuoteResponseDto,
    nullable: true,
    description: 'The quote; null while `needs_quote`.',
  })
  quote!: AdminOccasionQuoteResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2027-01-06T11:00:00.000Z',
    description: 'When the quote expires (UTC); null while `needs_quote`.',
  })
  quoteExpiresAt!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 30,
    description:
      'The deposit’s share in percent, taken when quoted; null before.',
  })
  depositPct!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 299570,
    description: 'The deposit, in halalas; null until quoted.',
  })
  depositHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 698997,
    description:
      'The balance (quote − deposit), in halalas; null until quoted.',
  })
  balanceHalalas!: number | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the balance can be paid (UTC); null before the deposit (#122).',
  })
  balanceOpensAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the balance is due (UTC); null before the deposit (#122).',
  })
  balanceDueAt!: string | null;

  @ApiProperty({
    enum: ['online', 'cod'],
    nullable: true,
    example: null,
    description: 'How the balance is paid; null until chosen (#122).',
  })
  balanceMethod!: 'online' | 'cod' | null;

  @ApiProperty({
    type: [AdminOccasionPaymentPartResponseDto],
    description:
      'The payment parts: deposit and balance, or full; empty until quoted.',
  })
  payments!: AdminOccasionPaymentPartResponseDto[];

  @ApiProperty({
    type: [AdminOccasionRefundResponseDto],
    description: 'The order’s refunds (#122).',
  })
  refunds!: AdminOccasionRefundResponseDto[];

  @ApiProperty({
    enum: OCCASION_ACTIONS.admin,
    enumName: 'OccasionAdminAction',
    isArray: true,
    example: ['reject'],
    description: 'What an admin can do now.',
  })
  allowedActions!: (typeof OCCASION_ACTIONS.admin)[number][];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'The order, from the first payment (#122); null before.',
  })
  orderId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The order number; null before the first payment.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    enum: OCCASION_ACTOR_TYPES,
    enumName: 'OccasionActorType',
    nullable: true,
    example: null,
    description: 'Who cancelled it; null unless `cancelled`.',
  })
  cancelledBy!: (typeof OCCASION_ACTOR_TYPES)[number] | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Why; null without a reason.',
  })
  cancelReason!: string | null;

  @ApiProperty({
    type: [AdminOccasionTimelineEntryResponseDto],
    description: 'The status events, oldest first.',
  })
  timeline!: AdminOccasionTimelineEntryResponseDto[];

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T10:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T11:00:00.000Z',
    description: 'When it last changed (UTC).',
  })
  updatedAt!: string;
}
