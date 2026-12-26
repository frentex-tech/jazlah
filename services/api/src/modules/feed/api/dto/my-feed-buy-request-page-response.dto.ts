import { ApiProperty } from '@nestjs/swagger';
import { MyFeedBuyRequestResponseDto } from './my-feed-buy-request-response.dto';

/** A page of «طلباتي» (feed.md §4.5), newest first. */
export class MyFeedBuyRequestPageResponseDto {
  @ApiProperty({
    type: [MyFeedBuyRequestResponseDto],
    description: 'The requests.',
  })
  items!: MyFeedBuyRequestResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The cursor of the next page; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;
}
