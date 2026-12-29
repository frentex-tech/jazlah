import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { OCCASION_ACTIONS } from '../../domain/occasion-actions.constants';
import type { OccasionCustomerAction } from '../../domain/occasion-customer-action.type';
import type { OccasionRequestStatus } from '../../domain/occasion-request-status.type';
import { OCCASION_REQUEST_STATUSES } from '../../domain/occasion-request-statuses.constants';
import { OccasionTypeRefResponseDto } from './occasion-type-ref-response.dto';

/** A row of «طلبات المناسبات». */
export class OccasionListItemResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b',
    description: 'The request (UUID).',
  })
  id!: string;

  @ApiProperty({ example: 'OC-1042', description: 'Its number.' })
  number!: string;

  @ApiProperty({
    enum: OCCASION_REQUEST_STATUSES,
    enumName: 'OccasionRequestStatus',
    example: 'quoted',
    description: 'Its status (texts as in the detail).',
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
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The city, the same value as the detail’s: the delivery city as the customer wrote it (the same text in both languages), or the pickup point’s city; null without one.',
  })
  city!: LocalizedTextResponseDto | null;

  @ApiProperty({
    example: '2027-01-14',
    description: 'The event’s Riyadh day.',
  })
  eventDate!: string;

  @ApiProperty({
    type: 'integer',
    example: 302_500,
    description: 'The quote, or the estimate while `needs_quote`, halalas.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2027-01-06T09:00:00.000Z',
    description: 'Until when the quote runs (UTC); null while `needs_quote`.',
  })
  quoteExpiresAt!: string | null;

  @ApiProperty({
    enum: OCCASION_ACTIONS.customer,
    enumName: 'OccasionCustomerAction',
    nullable: true,
    example: 'accept',
    description:
      'The first of the detail’s `allowedActions` (the row’s button); null when none.',
  })
  nextAction!: OccasionCustomerAction | null;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-04T09:00:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: string;

  @ApiPropertyOptional({
    example: false,
    description:
      'Whether any line is cooked (has a cook dish). A cooked request takes no animal: leave it out of the «link animal» sheet (link-occasion answers ANIMAL_NOT_LINKABLE `occasion_cooked`). Always sent by the API; optional in the schema only so clients built before it still parse.',
  })
  hasCooking?: boolean;
}
