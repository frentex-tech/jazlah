import { ApiProperty } from '@nestjs/swagger';
import { FEED_UNITS } from '@modules/feed';
import { POST_REMOVAL_REASONS } from '../../domain/post-removal-reasons.constants';
import { AdminFeedListingSellerResponseDto } from './admin-feed-listing-seller-response.dto';
import { FeedListingImageResponseDto } from './feed-listing-image-response.dto';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/** A listing on the admin list (contract §5.3): feed.md's `FeedListing` without location, with the moderation fields. */
export class AdminFeedListingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
    description: 'The listing (UUID).',
  })
  id!: string;

  @ApiProperty({ type: FeedTypeRefResponseDto, description: 'Its feed type.' })
  type!: FeedTypeRefResponseDto;

  @ApiProperty({ example: 'برسيم حجازي درجة أولى', description: 'Its title.' })
  title!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'برسيم نظيف محصود هذا الأسبوع.',
    description: 'Its description; null when none.',
  })
  description!: string | null;

  @ApiProperty({
    type: 'number',
    example: 120,
    description: 'The quantity on offer, in `unit`.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'number',
    nullable: true,
    example: 10,
    description: 'The smallest order, in `unit`; null when none.',
  })
  minOrderQuantity!: number | null;

  @ApiProperty({
    enum: FEED_UNITS,
    example: 'bale',
    description: 'The unit (feed.md D-2); the client holds its labels.',
  })
  unit!: string;

  @ApiProperty({
    type: 'number',
    nullable: true,
    example: 20,
    description: 'The weight of one unit in kg; null when not given.',
  })
  unitWeightKg!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 3800,
    description: 'The price per unit in halalas, as the seller entered it.',
  })
  priceHalalasPerUnit!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 190,
    description: 'The price per kg in halalas; null without a unit weight.',
  })
  pricePerKgHalalas!: number | null;

  @ApiProperty({ example: 'الخرج', description: 'The city, free text.' })
  city!: string;

  @ApiProperty({
    type: [FeedListingImageResponseDto],
    description: 'Its photos, in order.',
  })
  images!: FeedListingImageResponseDto[];

  @ApiProperty({ example: true, description: 'Whether the seller delivers.' })
  deliveryAvailable!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'داخل الخرج والرياض',
    description: 'Delivery notes; null when none.',
  })
  deliveryNotes!: string | null;

  @ApiProperty({
    enum: ['active', 'paused', 'expired', 'removed'],
    enumName: 'AdminFeedListingStatus',
    example: 'active',
    description: 'Its status; `deleted` listings are never shown.',
  })
  status!: 'active' | 'paused' | 'expired' | 'removed';

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-24T09:00:00.000Z',
    description: 'When it expires (UTC).',
  })
  expiresAt!: string;

  @ApiProperty({
    type: AdminFeedListingSellerResponseDto,
    description: 'The seller.',
  })
  seller!: AdminFeedListingSellerResponseDto;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description:
      'Its `open` and `in_review` reports («مُبلّغ عنه» when above 0).',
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
    example: '2026-12-25T09:00:00.000Z',
    description: 'When it was posted (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-25T09:00:00.000Z',
    description: 'When it last changed (UTC).',
  })
  updatedAt!: string;
}
