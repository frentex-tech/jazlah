import { ApiProperty } from '@nestjs/swagger';
import { STORY_LINK_KINDS } from '../../domain/story-link-kinds.constants';

/** Where a story leads: open that product's or store's page. */
export class StoryLinkResponseDto {
  @ApiProperty({
    enum: STORY_LINK_KINDS,
    enumName: 'StoryLinkKind',
    example: 'product',
    description: '`product` or `store`.',
  })
  kind!: (typeof STORY_LINK_KINDS)[number];

  @ApiProperty({
    format: 'uuid',
    example: '5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d',
    description: 'The product’s or the store’s id.',
  })
  id!: string;
}
