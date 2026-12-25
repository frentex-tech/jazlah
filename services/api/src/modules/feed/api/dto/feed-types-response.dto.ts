import { ApiProperty } from '@nestjs/swagger';
import { FeedTypeResponseDto } from './feed-type-response.dto';

/** The visible feed types (not paged: a bounded lookup). */
export class FeedTypesResponseDto {
  @ApiProperty({
    type: [FeedTypeResponseDto],
    description: 'By `sortOrder`, then the Arabic name.',
  })
  items!: FeedTypeResponseDto[];
}
