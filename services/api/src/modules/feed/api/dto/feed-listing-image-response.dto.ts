import { ApiProperty } from '@nestjs/swagger';

/** A listing photo (feed.md §3.2). */
export class FeedListingImageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51',
    description: 'The upload (UUID), as `imageMediaIds` names it.',
  })
  mediaId!: string;

  @ApiProperty({
    example: 'https://media.jazla-sa.com/feed/listing/9a1b2c3d.webp',
    description: 'Its stable public URL.',
  })
  url!: string;
}
