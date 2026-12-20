import { ApiProperty } from '@nestjs/swagger';
import { STORY_AUTHOR_TYPES } from '../../domain/story-author-types.constants';
import { PublicStoryResponseDto } from './public-story-response.dto';
import { StoryVendorResponseDto } from './story-vendor-response.dto';

/** One author's live stories: one circle of the stories bar. */
export class StoryGroupResponseDto {
  @ApiProperty({
    example: 'vendor:3c2b1a0f-9e8d-4c7b-a6f5-e4d3c2b1a0f9',
    description:
      'A stable key for the author, to remember what was seen: `vendor:<store id>`, `platform`, or `customer:<opaque>` (it never reveals who the customer is).',
  })
  key!: string;

  @ApiProperty({
    enum: STORY_AUTHOR_TYPES,
    enumName: 'StoryAuthorType',
    example: 'vendor',
    description: 'Who posted them.',
  })
  authorType!: (typeof STORY_AUTHOR_TYPES)[number];

  @ApiProperty({
    example: 'ملحمة الريان',
    description: 'The name under the circle: the newest story’s `authorName`.',
  })
  authorName!: string;

  @ApiProperty({
    type: StoryVendorResponseDto,
    nullable: true,
    description:
      'The store (its logo is the circle) for `vendor` and `platform`; for `customer`, the newest story’s store. Null only if the store no longer exists.',
  })
  vendor!: StoryVendorResponseDto | null;

  @ApiProperty({
    type: [PublicStoryResponseDto],
    description:
      'The author’s live stories, oldest first (the order they play in).',
  })
  stories!: PublicStoryResponseDto[];
}
