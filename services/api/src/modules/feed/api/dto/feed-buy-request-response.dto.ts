import { ApiProperty } from '@nestjs/swagger';
import { FEED_BUY_REQUEST_STATUSES } from '../../domain/feed-buy-request-statuses.constants';
import type { FeedBuyRequestStatus } from '../../domain/feed-buy-request-status.type';
import type { FeedUnit } from '../../domain/feed-unit.type';
import { FEED_UNITS } from '../../domain/feed-units.constants';
import { FeedBuyRequesterResponseDto } from './feed-buy-requester-response.dto';
import { FeedLocationResponseDto } from './feed-location-response.dto';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/**
 * A buy request on the public board and detail (feed.md §3.5). The client builds the
 * card title «مطلوب {quantity} {unit} {type}» / "Wanted: {quantity} {unit} of {type}".
 */
export class FeedBuyRequestResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The request id.',
    example: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
  })
  id!: string;

  @ApiProperty({ type: FeedTypeRefResponseDto, description: 'The feed type.' })
  type!: FeedTypeRefResponseDto;

  @ApiProperty({ description: 'How many units are wanted.', example: 5 })
  quantity!: number;

  @ApiProperty({
    enum: FEED_UNITS,
    enumName: 'FeedUnit',
    description: 'The unit.',
    example: 'ton',
  })
  unit!: FeedUnit;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'One bale or bag in kg (D-2); null otherwise or when not given.',
    example: null,
  })
  unitWeightKg!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description: 'The budget per unit in halalas; null when not given.',
    example: 185000,
  })
  budgetHalalasPerUnit!: number | null;

  @ApiProperty({ description: 'The city.', example: 'الرياض' })
  city!: string;

  @ApiProperty({
    type: FeedLocationResponseDto,
    nullable: true,
    description:
      'Where it is needed, rounded to 2 decimals (D-5; exact for the owner); null when not given.',
  })
  location!: FeedLocationResponseDto | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    description:
      'Kilometres from `near` (exact point, 0.1 km); null without `near` or a location.',
    example: null,
  })
  distanceKm!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date',
    description: 'The Riyadh day it is needed by; null when not given.',
    example: '2027-01-05',
  })
  neededBy!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Notes for sellers; null when none.',
    example: 'برسيم حجازي نظيف، الاستلام من المزرعة',
  })
  notes!: string | null;

  @ApiProperty({
    enum: FEED_BUY_REQUEST_STATUSES,
    enumName: 'FeedBuyRequestStatus',
    description:
      'As of now (D-7): an open request past `expiresAt` reads `expired`. AR/EN labels in feed.md §2.3.',
    example: 'open',
  })
  status!: FeedBuyRequestStatus;

  @ApiProperty({
    format: 'date-time',
    description:
      'When it stops taking responses: the earlier of the end of `neededBy` (23:59:59 Riyadh) and `createdAt + buyRequestDays`.',
    example: '2027-01-05T20:59:59.000Z',
  })
  expiresAt!: string;

  @ApiProperty({
    description: 'How many distinct sellers responded («رد واحد» / «3 ردود»).',
    example: 3,
  })
  responsesCount!: number;

  @ApiProperty({
    type: FeedBuyRequesterResponseDto,
    description: 'Who posted it (first name only, D-4).',
  })
  requester!: FeedBuyRequesterResponseDto;

  @ApiProperty({
    format: 'date-time',
    description: 'When it was posted (UTC).',
    example: '2026-12-25T07:00:00.000Z',
  })
  createdAt!: string;
}
