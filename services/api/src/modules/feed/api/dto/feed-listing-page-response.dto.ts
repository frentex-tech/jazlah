import { ApiProperty } from '@nestjs/swagger';
import { FeedListingResponseDto } from './feed-listing-response.dto';

/** A page of the public listings (feed.md §4.1), with the count of every match. */
export class FeedListingPageResponseDto {
  @ApiProperty({ type: [FeedListingResponseDto], description: 'The listings.' })
  items!: FeedListingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      "The next page's `cursor`, for the same filters and sort; null on the last page.",
  })
  nextCursor!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 24,
    description:
      'Every listing matching the filters, ignoring the cursor: «عرض 24 إعلانًا».',
  })
  totalCount!: number;
}
