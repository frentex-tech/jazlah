import { ApiProperty } from '@nestjs/swagger';
import { FEED_UNITS } from '../../domain/feed-units.constants';
import type { FeedUnit } from '../../domain/feed-unit.type';
import { FEED_LISTING_STATUSES } from '../../domain/feed-listing-statuses.constants';
import type { FeedListingStatus } from '../../domain/feed-listing-status.type';
import { FeedListingImageResponseDto } from './feed-listing-image-response.dto';
import { FeedListingSellerResponseDto } from './feed-listing-seller-response.dto';
import { FeedLocationResponseDto } from './feed-location-response.dto';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/** A listing in public browse and the public detail (feed.md §3.2). */
export class FeedListingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6c1e2f40-8b3a-4d5e-9f60-7a8b9c0d1e21',
    description: 'The listing (UUID).',
  })
  id!: string;

  @ApiProperty({ type: FeedTypeRefResponseDto, description: 'Its feed type.' })
  type!: FeedTypeRefResponseDto;

  @ApiProperty({
    example: 'برسيم حجازي درجة أولى',
    description: 'The title as the seller wrote it.',
  })
  title!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'برسيم نظيف محصود هذا الأسبوع.',
    description: 'The description, or null.',
  })
  description!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 120,
    description: 'Units for sale.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 10,
    description: 'The smallest order, or null.',
  })
  minOrderQuantity!: number | null;

  @ApiProperty({
    enum: FEED_UNITS,
    example: 'bale',
    description: 'The unit; the client holds its labels and plurals.',
  })
  unit!: FeedUnit;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 20,
    description:
      'The weight of one bale or bag in kg (D-2); null for ton and kg or when not given.',
  })
  unitWeightKg!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 3800,
    description: 'The price of one unit in halalas, as the seller set it.',
  })
  priceHalalasPerUnit!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 190,
    description:
      "The unit price over the unit's weight in kg, rounded half up; null for a bale or bag with no weight.",
  })
  pricePerKgHalalas!: number | null;

  @ApiProperty({ example: 'الخرج', description: 'The city.' })
  city!: string;

  @ApiProperty({
    type: FeedLocationResponseDto,
    description:
      'Where the feed is: rounded to 2 decimals here (D-5), exact for the owner.',
  })
  location!: FeedLocationResponseDto;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 12.4,
    description:
      'Kilometres from `near` to the exact point, to 0.1; null without `near` (always null for the owner).',
  })
  distanceKm!: number | null;

  @ApiProperty({
    type: [FeedListingImageResponseDto],
    description: "1 to 5 photos in the seller's order; the first is the cover.",
  })
  images!: FeedListingImageResponseDto[];

  @ApiProperty({ example: true, description: 'Whether the seller delivers.' })
  deliveryAvailable!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'داخل الخرج والرياض',
    description: 'Delivery notes, or null.',
  })
  deliveryNotes!: string | null;

  @ApiProperty({
    enum: FEED_LISTING_STATUSES,
    example: 'active',
    description:
      'The status as of now (feed.md §2.2, D-7); always `active` in browse and the public detail.',
  })
  status!: FeedListingStatus;

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-24T09:00:00.000Z',
    description: 'When the listing ends unless renewed.',
  })
  expiresAt!: string;

  @ApiProperty({
    type: FeedListingSellerResponseDto,
    description: 'The seller (always approved: the client shows «بائع معتمد»).',
  })
  seller!: FeedListingSellerResponseDto;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-25T09:00:00.000Z',
    description: 'When it was posted; a renew does not change it (D-8).',
  })
  createdAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-25T09:00:00.000Z',
    description: 'When it last changed.',
  })
  updatedAt!: string;
}
