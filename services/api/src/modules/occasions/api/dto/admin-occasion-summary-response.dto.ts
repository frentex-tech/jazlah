import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { OCCASION_FULFILMENTS } from '../../domain/occasion-fulfilments.constants';
import { OCCASION_REQUEST_STATUSES } from '../../domain/occasion-request-statuses.constants';
import { OCCASION_REVIEW_REASONS } from '../../domain/occasion-review-reasons.constants';
import { AdminOccasionCustomerResponseDto } from './admin-occasion-customer-response.dto';
import { OccasionTypeRefResponseDto } from './occasion-type-ref-response.dto';

/** One row of the admin occasions queue. */
export class AdminOccasionSummaryResponseDto {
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
    example: 'needs_quote',
    description: 'Where the request is.',
  })
  status!: (typeof OCCASION_REQUEST_STATUSES)[number];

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
    type: OccasionTypeRefResponseDto,
    description: 'The occasion.',
  })
  type!: OccasionTypeRefResponseDto;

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
    enum: OCCASION_FULFILMENTS,
    enumName: 'OccasionFulfilment',
    example: 'delivery',
    description: 'Delivered, or collected.',
  })
  fulfilment!: (typeof OCCASION_FULFILMENTS)[number];

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The delivery city, as the customer wrote it (the same text in both languages); null for pickup or without a city.',
  })
  city!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: 'integer',
    example: 1106500,
    description: 'The quote, or the estimate while `needs_quote`, in halalas.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When the quote expires (UTC); null while `needs_quote`.',
  })
  quoteExpiresAt!: string | null;

  @ApiProperty({
    example: false,
    description:
      'Whether the balance is past due: `deposit_paid`, marked overdue at `balanceDueAt`.',
  })
  balanceOverdue!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The order number; null before the first payment.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T10:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
