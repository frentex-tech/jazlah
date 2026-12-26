import { ApiProperty } from '@nestjs/swagger';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/** A visible feed type, a chip or filter of «سوق الأعلاف» (feed.md §3.1). */
export class FeedTypeResponseDto extends FeedTypeRefResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'The display order, lowest first.',
  })
  sortOrder!: number;
}
