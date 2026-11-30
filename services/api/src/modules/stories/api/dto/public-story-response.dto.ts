import { ApiProperty } from '@nestjs/swagger';
import { STORY_MEDIA_KINDS } from '../../domain/story-media-kinds.constants';
import { StoryVendorResponseDto } from './story-vendor-response.dto';

/** An approved story, as everyone sees it in the feed. */
export class PublicStoryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9d8c7b6a-5f4e-4d3c-b2a1-0f9e8d7c6b5a',
    description: 'The story’s id.',
  })
  id!: string;

  @ApiProperty({
    enum: STORY_MEDIA_KINDS,
    example: 'photo',
    description: '`photo` or `video` (MP4): how to show `mediaUrl`.',
  })
  mediaKind!: (typeof STORY_MEDIA_KINDS)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/stories/media/2026/11/9d8c.jpg',
    description:
      'The photo or video, at a stable URL; null only if the file is gone (skip the story).',
  })
  mediaUrl!: string | null;

  @ApiProperty({
    example: 'خالد',
    description: 'The first name of the customer who posted it.',
  })
  authorName!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مفطح العزيمة وصل طازج وفي وقته',
    description: 'The customer’s caption; null for none.',
  })
  caption!: string | null;

  @ApiProperty({
    type: StoryVendorResponseDto,
    nullable: true,
    description:
      'The store the order came from; null only if the store no longer exists.',
  })
  vendor!: StoryVendorResponseDto | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-11-30T09:15:00.000Z',
    description: 'When the customer posted it (UTC).',
  })
  createdAt!: string;
}
