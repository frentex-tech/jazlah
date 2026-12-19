import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsUUID } from 'class-validator';
import { STORY_LINK_KINDS } from '../../domain/story-link-kinds.constants';

/** Where a new story leads. */
export class StoryLinkDto {
  @ApiProperty({
    enum: STORY_LINK_KINDS,
    enumName: 'StoryLinkKind',
    example: 'product',
    description: '`product` or `store`.',
  })
  @IsIn(STORY_LINK_KINDS)
  kind!: (typeof STORY_LINK_KINDS)[number];

  @ApiProperty({
    format: 'uuid',
    example: '5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d',
    description:
      'A published product, or an active store. A vendor links only its own product or its own store. Otherwise VALIDATION_FAILED on `link.id` (`notFound`).',
  })
  @IsUUID()
  id!: string;
}
