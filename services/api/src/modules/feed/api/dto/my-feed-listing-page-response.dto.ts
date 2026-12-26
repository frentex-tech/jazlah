import { ApiProperty } from '@nestjs/swagger';
import { MyFeedListingResponseDto } from './my-feed-listing-response.dto';

/** A page of the owner's listings, newest first. */
export class MyFeedListingPageResponseDto {
  @ApiProperty({
    type: [MyFeedListingResponseDto],
    description: 'The listings.',
  })
  items!: MyFeedListingResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: "The next page's `cursor`; null on the last page.",
  })
  nextCursor!: string | null;
}
