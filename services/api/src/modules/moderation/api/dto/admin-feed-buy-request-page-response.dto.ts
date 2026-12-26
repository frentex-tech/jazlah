import { ApiProperty } from '@nestjs/swagger';
import { AdminFeedBuyRequestResponseDto } from './admin-feed-buy-request-response.dto';

/** One page of admin buy requests. */
export class AdminFeedBuyRequestPageResponseDto {
  @ApiProperty({
    type: [AdminFeedBuyRequestResponseDto],
    description: 'The buy requests on this page.',
  })
  items!: AdminFeedBuyRequestResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
