import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

/** The whole set of feed rules (feed.md §6); every field is required (a replace, not a patch). */
export class UpdateFeedSettingsDto {
  @ApiProperty({
    type: 'integer',
    minimum: 7,
    maximum: 90,
    example: 30,
    description:
      'Life of a new or renewed listing, 7 to 90 days. Existing listings keep their end.',
  })
  @IsInt()
  @Min(7)
  @Max(90)
  listingDays!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 6,
    maximum: 168,
    example: 48,
    description:
      'Hours before a listing ends that the expiring-soon push goes, 6 to 168, and under `listingDays × 24` (VALIDATION_FAILED `lessThanListingHours` otherwise).',
  })
  @IsInt()
  @Min(6)
  @Max(168)
  expiringSoonHours!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 60,
    example: 14,
    description: 'The longest life of a buy request, 1 to 60 days.',
  })
  @IsInt()
  @Min(1)
  @Max(60)
  buyRequestDays!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 200,
    example: 20,
    description: 'Active plus paused listings per seller, 1 to 200.',
  })
  @IsInt()
  @Min(1)
  @Max(200)
  maxActiveListings!: number;
}
