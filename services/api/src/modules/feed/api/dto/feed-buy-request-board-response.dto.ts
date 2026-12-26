import { ApiProperty } from '@nestjs/swagger';
import { FeedBuyRequestResponseDto } from './feed-buy-request-response.dto';

/** A page of the public board (feed.md §4.1). */
export class FeedBuyRequestBoardResponseDto {
  @ApiProperty({
    type: [FeedBuyRequestResponseDto],
    description: 'The requests.',
  })
  items!: FeedBuyRequestResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description:
      'The cursor of the next page with the same query; null on the last page.',
    example: null,
  })
  nextCursor!: string | null;

  @ApiProperty({
    description: 'Every request matching the filters, whatever the cursor.',
    example: 2,
  })
  totalCount!: number;
}
