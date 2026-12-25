import { ApiProperty } from '@nestjs/swagger';
import { FeedBanResponseDto } from './feed-ban-response.dto';

/** One page of banned customers, newest ban first. */
export class FeedBanPageResponseDto {
  @ApiProperty({
    type: [FeedBanResponseDto],
    description: 'The banned customers on this page.',
  })
  items!: FeedBanResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJrIjoiMDAxIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
