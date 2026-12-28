import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { OccasionLinkedAnimalResponseDto } from './occasion-linked-animal-response.dto';
import { OCCASION_ACTIONS } from '../../domain/occasion-actions.constants';
import type { OccasionActorType } from '../../domain/occasion-actor-type.type';
import { OCCASION_ACTOR_TYPES } from '../../domain/occasion-actor-types.constants';
import type { OccasionCustomerAction } from '../../domain/occasion-customer-action.type';
import type { OccasionFulfilment } from '../../domain/occasion-fulfilment.type';
import { OCCASION_FULFILMENTS } from '../../domain/occasion-fulfilments.constants';
import { OCCASION_PAYMENT_METHODS } from '../../domain/occasion-payment-methods.constants';
import { OCCASION_PAYMENT_PART_STATUSES } from '../../domain/occasion-payment-part-statuses.constants';
import type { OccasionRequestStatus } from '../../domain/occasion-request-status.type';
import { OCCASION_REQUEST_STATUSES } from '../../domain/occasion-request-statuses.constants';
import type { OccasionReviewReason } from '../../domain/occasion-review-reason.type';
import { OCCASION_REVIEW_REASONS } from '../../domain/occasion-review-reasons.constants';
import { OccasionAddressResponseDto } from './occasion-address-response.dto';
import { OccasionBreakdownEntryResponseDto } from './occasion-breakdown-entry-response.dto';
import { OccasionLineResponseDto } from './occasion-line-response.dto';
import { OccasionPaymentPartResponseDto } from './occasion-payment-part-response.dto';
import { OccasionPickupPointResponseDto } from './occasion-pickup-point-response.dto';
import { OccasionQuoteResponseDto } from './occasion-quote-response.dto';
import { OccasionRefundResponseDto } from './occasion-refund-response.dto';
import { OccasionTimelineEntryResponseDto } from './occasion-timeline-entry-response.dto';
import { OccasionTypeRefResponseDto } from './occasion-type-ref-response.dto';

/**
 * An occasion request as its customer sees it («تفاصيل طلب المناسبة», contract §5.3):
 * every action answers it, the same body as the next GET. The admin detail
 * (`AdminOccasionResponseDto`) is every field of it but `paymentMethods` and
 * `refundOnCancelHalalas`, plus `customer` and `quote.quotedBy`, with the admin actions.
 */
export class OccasionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b',
    description: 'The request (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'OC-1042',
    description: 'The number the customer quotes, `OC-<n>`.',
  })
  number!: string;

  @ApiProperty({
    enum: OCCASION_REQUEST_STATUSES,
    enumName: 'OccasionRequestStatus',
    example: 'quoted',
    description:
      '`needs_quote` «بانتظار التسعير», `quoted` «أُرسل العرض», `accepted` «قُبل العرض», `deposit_paid` «دُفع العربون», `scheduled` «مؤكد», `fulfilled` «تم التسليم», `cancelled` «ملغي», `expired` «انتهى العرض».',
  })
  status!: OccasionRequestStatus;

  @ApiProperty({
    type: OccasionTypeRefResponseDto,
    description: 'The occasion type.',
  })
  type!: OccasionTypeRefResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The lines on one line, e.g. «2 × خروف نعيمي».',
  })
  summary!: LocalizedTextResponseDto;

  @ApiProperty({
    example: 'أبو خالد',
    description: 'The host’s name («اسم صاحب المناسبة»).',
  })
  hostName!: string;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 60,
    description: 'How many guests; null when not given.',
  })
  guestCount!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'How many carcasses in all.',
  })
  carcasses!: number;

  @ApiProperty({
    example: '2027-01-14',
    description: 'The event’s Riyadh day, `yyyy-MM-dd`.',
  })
  eventDate!: string;

  @ApiProperty({
    type: TimeWindowDto,
    description: 'The arrival window, Riyadh time.',
  })
  window!: TimeWindowDto;

  @ApiProperty({
    enum: OCCASION_FULFILMENTS,
    enumName: 'OccasionFulfilment',
    example: 'delivery',
    description: '`delivery` («توصيل») or `pickup` («استلام»).',
  })
  fulfilment!: OccasionFulfilment;

  @ApiProperty({
    type: OccasionAddressResponseDto,
    nullable: true,
    description: 'The delivery address as sent; null for pickup.',
  })
  address!: OccasionAddressResponseDto | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The delivery city, as the customer wrote it (the same text in both languages), as in the list rows; null for pickup or without a city.',
  })
  city!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: OccasionPickupPointResponseDto,
    nullable: true,
    description: 'Where to collect, for pickup; null for delivery.',
  })
  pickupPoint!: OccasionPickupPointResponseDto | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'استراحة الياسمين، البوابة الشرقية',
    description: 'A note on the place («وصف المكان»); null when none.',
  })
  locationNote!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'The customer’s notes («ملاحظات»); a request with notes waits for an admin quote. Null when none.',
  })
  notes!: string | null;

  @ApiProperty({
    type: [OccasionLineResponseDto],
    description: 'The lines, in order.',
  })
  lines!: OccasionLineResponseDto[];

  @ApiProperty({
    type: [OccasionBreakdownEntryResponseDto],
    description: 'The price breakdown of `totalHalalas` («ملخص السعر»).',
  })
  breakdown!: OccasionBreakdownEntryResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 302_500,
    description:
      'The estimate, halalas, VAT included: what the request was priced at when sent. Never changes.',
  })
  estimateHalalas!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 302_500,
    description: 'The quote, halalas; null while `needs_quote`.',
  })
  quotedHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 302_500,
    description:
      'What the customer pays: the quote, or the estimate while `needs_quote`.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 39_457,
    description:
      'The VAT inside `totalHalalas` (15/115, half up); informational.',
  })
  vatHalalas!: number;

  @ApiProperty({
    enum: OCCASION_REVIEW_REASONS,
    enumName: 'OccasionReviewReason',
    nullable: true,
    example: null,
    description:
      'Why it waits or waited for an admin quote: `carcasses`, `amount`, `notes`, `change_request`; null when quoted automatically.',
  })
  reviewReason!: OccasionReviewReason | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'The customer’s note asking for another quote; null when none.',
  })
  changeRequestNote!: string | null;

  @ApiProperty({
    type: OccasionQuoteResponseDto,
    nullable: true,
    description: 'The quote; null while `needs_quote`.',
  })
  quote!: OccasionQuoteResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2027-01-06T09:00:00.000Z',
    description:
      'Until when the quote can be accepted and the first payment made (UTC); null while `needs_quote`.',
  })
  quoteExpiresAt!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 30,
    description:
      'The deposit’s share of the quote, percent (100: no balance); null until quoted.',
  })
  depositPct!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 90_750,
    description:
      'The deposit («العربون»), halalas (half up); null until quoted.',
  })
  depositHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 211_750,
    description:
      'The balance («الباقي»), halalas: the quote less the deposit; null until quoted.',
  })
  balanceHalalas!: number | null;

  @ApiPropertyOptional({
    type: OccasionLinkedAnimalResponseDto,
    nullable: true,
    description:
      'The reserved animal linked to the request (animals.md §4.4); null without one. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  linkedAnimal!: OccasionLinkedAnimalResponseDto | null;

  @ApiPropertyOptional({
    type: 'integer',
    example: 0,
    description:
      'Already paid toward the occasion by the linked animal (its deposit + visit-fee credit), halalas; 0 without one. Comes off the deposit first, then the balance. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  prepaidHalalas!: number;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 90_750,
    description:
      'The deposit still to pay: `depositHalalas` less `prepaidHalalas`, never below 0, halalas; null until quoted. Equal to `depositHalalas` without a linked animal. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  depositDueHalalas!: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 211_750,
    description:
      'The balance still to pay: `balanceHalalas` less what `prepaidHalalas` leaves after the deposit, never below 0, halalas; null until quoted. Equal to `balanceHalalas` without a linked animal. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  balanceDueHalalas!: number | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the balance can first be paid: the deposit’s capture (UTC); null before.',
  })
  balanceOpensAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the balance is due (UTC); null before the deposit and once the request is cancelled.',
  })
  balanceDueAt!: string | null;

  @ApiProperty({
    enum: ['online', 'cod'],
    enumName: 'OccasionBalanceMethod',
    nullable: true,
    example: null,
    description:
      'How the balance is paid: `online` or `cod` (cash); null until chosen.',
  })
  balanceMethod!: 'online' | 'cod' | null;

  @ApiProperty({
    type: [OccasionPaymentPartResponseDto],
    description:
      '`[deposit, balance]`, or `[full]` once paid in full; empty until quoted.',
  })
  payments!: OccasionPaymentPartResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      'What has been paid, halalas: the `paid` parts of `payments` less what was refunded of them. 0 before the first payment.',
  })
  paidHalalas!: number;

  @ApiProperty({
    enum: OCCASION_PAYMENT_PART_STATUSES,
    enumName: 'OccasionPaymentPartStatus',
    nullable: true,
    example: 'locked',
    description:
      'The `balance` part’s `status` in `payments`; null without a balance part (paid in full, or not quoted yet).',
  })
  balanceStatus!: (typeof OCCASION_PAYMENT_PART_STATUSES)[number] | null;

  @ApiProperty({
    enum: OCCASION_PAYMENT_METHODS,
    enumName: 'OccasionPaymentMethod',
    isArray: true,
    example: ['mada', 'card'],
    description:
      'The methods for the next payable part; empty when none is payable. Clients filter nothing.',
  })
  paymentMethods!: (typeof OCCASION_PAYMENT_METHODS)[number][];

  @ApiProperty({
    type: [OccasionRefundResponseDto],
    description:
      'The order’s refunds, and the whole refund of a payment captured late (to its card), oldest first; empty while nothing is paid.',
  })
  refunds!: OccasionRefundResponseDto[];

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 0,
    description:
      'What cancelling now would refund, halalas: 0 before any payment; null when the customer can’t cancel.',
  })
  refundOnCancelHalalas!: number | null;

  @ApiProperty({
    enum: OCCASION_ACTIONS.customer,
    enumName: 'OccasionCustomerAction',
    isArray: true,
    example: ['accept', 'request_change', 'cancel'],
    description:
      'What the customer can do now, in this order: `accept` «قبول العرض», `request_change` «طلب تعديل», `pay_deposit`, `pay_full`, `pay_balance`, `choose_cod_balance`, `cancel` «إلغاء الطلب». Show a button only for these.',
  })
  allowedActions!: OccasionCustomerAction[];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description: 'The order made at the first payment; null before.',
  })
  orderId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'That order’s number; null before.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    enum: OCCASION_ACTOR_TYPES,
    enumName: 'OccasionActorType',
    nullable: true,
    example: null,
    description:
      'Who cancelled it: `customer`, `admin` (a rejection) or `system`; null unless cancelled.',
  })
  cancelledBy!: OccasionActorType | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Why it was cancelled or rejected; null when not given.',
  })
  cancelReason!: string | null;

  @ApiProperty({
    type: [OccasionTimelineEntryResponseDto],
    description: 'What happened to it, oldest first («سجل الطلب»).',
  })
  timeline!: OccasionTimelineEntryResponseDto[];

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T09:00:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T09:00:00.000Z',
    description: 'When it last changed (UTC).',
  })
  updatedAt!: string;
}
