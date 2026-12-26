import { ApiProperty } from '@nestjs/swagger';
import { FeedTypeResponseDto } from './feed-type-response.dto';

/** A feed type as the admin manages it (feed.md §3.1 `AdminFeedType`). */
export class AdminFeedTypeResponseDto extends FeedTypeResponseDto {
  @ApiProperty({
    example: false,
    description:
      'Hidden: no new listing, request or application may use it; its old ones stay readable.',
  })
  isHidden!: boolean;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Its listings that are live now (`active` and not expired).',
  })
  activeListingsCount!: number;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-26T00:01:00.000Z',
    description: 'When it was added (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-26T00:01:00.000Z',
    description: 'When it last changed (UTC).',
  })
  updatedAt!: string;
}
