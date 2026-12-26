import { ApiProperty } from '@nestjs/swagger';
import { FEED_UNITS } from '@modules/feed';
import { POST_REMOVAL_REASONS } from '../../domain/post-removal-reasons.constants';
import { AdminFeedBuyRequestOwnerResponseDto } from './admin-feed-buy-request-owner-response.dto';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/** A buy request on the admin list (contract §5.3): feed.md's `FeedBuyRequest` without location, `owner` for `requester`, with the moderation fields. */
export class AdminFeedBuyRequestResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'b7c8d9e0-f1a2-4b3c-8d4e-5f6a7b8c9d01',
    description: 'The buy request (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: FeedTypeRefResponseDto,
    description: 'The feed type wanted.',
  })
  type!: FeedTypeRefResponseDto;

  @ApiProperty({
    type: 'number',
    example: 5,
    description: 'The quantity wanted, in `unit`.',
  })
  quantity!: number;

  @ApiProperty({
    enum: FEED_UNITS,
    example: 'ton',
    description: 'The unit (feed.md D-2); the client holds its labels.',
  })
  unit!: string;

  @ApiProperty({
    type: 'number',
    nullable: true,
    example: null,
    description: 'The weight of one unit in kg; null when not given.',
  })
  unitWeightKg!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 185000,
    description: 'The budget per unit in halalas; null when not given.',
  })
  budgetHalalasPerUnit!: number | null;

  @ApiProperty({ example: 'الرياض', description: 'The city, free text.' })
  city!: string;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    example: null,
    description: 'The Riyadh day it is needed by, `yyyy-MM-dd`; null when any.',
  })
  neededBy!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'برسيم حجازي نظيف، الاستلام من المزرعة',
    description: 'The owner’s notes; null when none.',
  })
  notes!: string | null;

  @ApiProperty({
    enum: ['open', 'closed', 'expired', 'removed'],
    enumName: 'AdminFeedBuyRequestStatus',
    example: 'open',
    description: 'Its status.',
  })
  status!: 'open' | 'closed' | 'expired' | 'removed';

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-08T07:00:00.000Z',
    description: 'When it expires (UTC).',
  })
  expiresAt!: string;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description: 'How many sellers answered it.',
  })
  responsesCount!: number;

  @ApiProperty({
    type: AdminFeedBuyRequestOwnerResponseDto,
    description: 'Who asked.',
  })
  owner!: AdminFeedBuyRequestOwnerResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description: 'Its `open` and `in_review` reports.',
  })
  openReports!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When an admin removed it (UTC); null unless removed.',
  })
  removedAt!: string | null;

  @ApiProperty({
    type: String,
    enum: POST_REMOVAL_REASONS,
    enumName: 'FeedPostRemovalReason',
    nullable: true,
    example: null,
    description: 'Why it was removed (§3.5); null unless removed.',
  })
  removedReasonCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The note shown with the removal reason; null when none.',
  })
  removedNote!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-25T07:00:00.000Z',
    description: 'When it was posted (UTC).',
  })
  createdAt!: string;
}
